// Three hockey cards fanned in a small dirty hand. Turn them over, read about people who never existed, and pull one out. He does not let go at once.
import { Mini } from '../../story/mini';
import { E } from '../../core/engine';
import { clamp, damp, lerp, rng, smooth, PI } from '../../core/util';
import { cardArt, cardBack, cardOf, type Card } from './cards';
import { fanHand, pinchHand } from './h1-hands';
import { box, dot, Hand, haze, helpFor, layer, line, oval, room, SKIN, snd, type G } from './h1-kit';
export interface HockeyCardO {
  /** two to five cards, by number: see `CARDS` in cards.ts */
  cards?: number[];
  /** a slab of gum sticks to the back of the first one you turn over, for about a second */
  gum?: boolean;
  /** behind it: the counter of a shop with three dollars on it, or nothing but the dark */
  on?: 'counter' | 'dark';
  /** what he wrote on his hand so as not to forget it */
  note?: string;
  onLook?: (n: number, side: 'front' | 'back', card: Card) => void;
  onGum?: () => void;
  /** he is holding on: called once, when the player starts to pull */
  onPull?: (n: number) => void;
  onPick?: (n: number, card: Card) => void;
}
export interface HockeyCardR {
  n: number;
  card: Card;
  /** cards held up, and cards turned over */
  looked: number[];
  read: number[];
  flips: number;
  gum: boolean;
  secs: number;
}
interface Held {
  n: number;
  x: number;
  y: number;
  rot: number;
  k: number;
  /** 0 front, 1 back; `to` is where it is turning */
  flip: number;
  to: number;
  front: HTMLCanvasElement;
  back: HTMLCanvasElement | null;
  wob: number;
}
/** a shop counter, out of focus: everything he owns, and what he has already spent */
function counter(g: G, W: number, H: number, up: boolean) {
  const r = rng(35);
  let q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, '#6d4629');
  q.addColorStop(1, '#4c2f1b');
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
  haze(g, W, H, 3, (g) => {
    for (let i = 0; i < 8; i++) {
      const y = (i * H) / 7 - 30;
      g.fillStyle = i % 2 ? 'rgba(255,196,130,.07)' : 'rgba(30,12,4,.09)';
      g.fillRect(0, y, W, H / 7);
      // prettier-ignore
      line(g, [[-5, y], [W * 0.5, y + 3], [W + 5, y - 1]], 3, 'rgba(34,16,8,.55)', false);
      for (let k = 0; k < 9; k++) {
        const a = r() * W,
          b = y + 10 + r() * (H / 7 - 20),
          L = r.r(80, 260);
        // prettier-ignore
        line(g, [[a, b], [a + L / 2, b + r.r(-5, 5)], [a + L, b]], r.r(1, 2.6), r() < 0.7 ? 'rgba(40,18,8,.26)' : 'rgba(255,206,146,.13)');
      }
    }
  });
  const F = 3.6;
  haze(g, W, H, F, (g) => {
    const flat = (x: number, y: number, rot: number, k: number, f: () => void) => {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.scale(k, k);
      g.shadowColor = 'rgba(18,8,2,.6)';
      /* shadows do not know about scales */
      g.shadowBlur = 16 / F;
      g.shadowOffsetY = 8 / F;
      f();
      g.restore();
    };
    /* three dollars. They have been in a shoe */
    const bill = (n: number) => () => {
      const e = rng(n + 60),
        w = 250,
        h = 106;
      g.beginPath();
      // prettier-ignore
      for (const [x, y] of [[-w / 2, -h / 2], [0, -h / 2 + e.r(-4, 4)], [w / 2, -h / 2], [w / 2 + e.r(-3, 3), 0], [w / 2, h / 2], [0, h / 2 + e.r(-4, 4)], [-w / 2, h / 2], [-w / 2 + e.r(-3, 3), 0]]) g.lineTo(x, y);
      g.closePath();
      g.fillStyle = '#c3c9a8';
      g.fill();
      g.shadowColor = 'transparent';
      g.clip();
      g.strokeStyle = g.fillStyle = '#41593f';
      g.lineWidth = 5;
      g.strokeRect(-w / 2 + 11, -h / 2 + 10, w - 22, h - 20);
      g.lineWidth = 1.6;
      g.strokeRect(-w / 2 + 18, -h / 2 + 17, w - 36, h - 34);
      oval(g, 0, 0, 34, 37, '#41593f');
      oval(g, 0, 0, 29, 32, '#cfd5b4');
      /* a pine, which is as good as a president */
      g.fillStyle = '#41593f';
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(-10 - i * 4, -2 + i * 10);
        g.lineTo(0, -24 + i * 11);
        g.lineTo(10 + i * 4, -2 + i * 10);
        g.fill();
      }
      g.fillRect(-2, 18, 4, 9);
      g.font = '800 27px Overpass,sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const s of [-1, 1]) for (const t of [-1, 1]) g.fillText('1', s * (w / 2 - 31), t * (h / 2 - 29) + 2);
      for (let i = 0; i < 12; i++) g.fillRect((i < 6 ? -1 : 1) * 62 - 20, -20 + (i % 6) * 8, 40, 2.4);
      /* folded, sat on, washed once */
      for (let i = 0; i < 9; i++) {
        const x = e.r(-w / 2, w / 2),
          t = e.r(-26, 26),
          z = g.createLinearGradient(x - 14, 0, x + 14, t);
        z.addColorStop(0, 'rgba(30,40,20,0)');
        z.addColorStop(0.5, `rgba(30,40,20,${e.r(0.12, 0.3)})`);
        z.addColorStop(0.55, 'rgba(255,255,236,.4)');
        z.addColorStop(1, 'rgba(255,255,236,0)');
        g.fillStyle = z;
        g.fillRect(x - 14, -h / 2, 28, h);
      }
    };
    // prettier-ignore
    const B: [number, number, number][] = up ? [[118, 128, -0.5], [150, 236, 0.22], [92, 330, -0.12]] : [[128, 150, -0.42], [176, 262, 0.2], [112, 368, -0.1]];
    B.forEach(([x, y, a], i) => flat(x, y, a, up ? 0.92 : 1, bill(i)));
    /* the pack they came in */
    flat(up ? 528 : 868, up ? 196 : 190, 0.34, up ? 0.86 : 1, () => {
      const e = rng(4),
        // prettier-ignore
        P: [number, number][] = [[-88, 128], [-94, -60]];
      for (let i = 0; i <= 12; i++) P.push([-94 + i * 15.6, -74 + (i % 2 ? -22 : 10) + e.r(-9, 9)]);
      P.push([92, 124]);
      g.beginPath();
      P.forEach(([x, y]) => g.lineTo(x, y));
      g.closePath();
      g.fillStyle = '#1f5b52';
      g.fill();
      g.shadowColor = 'transparent';
      g.clip();
      g.fillStyle = '#e0a63a';
      for (let i = -4; i < 7; i++) {
        g.beginPath();
        g.moveTo(-120 + i * 40, 140);
        g.lineTo(-104 + i * 40, 140);
        g.lineTo(-24 + i * 40, 62);
        g.lineTo(-40 + i * 40, 62);
        g.fill();
      }
      oval(g, 0, -6, 78, 42, '#17120f', -0.12);
      oval(g, 0, -14, 78, 40, '#2b2420', -0.12);
      g.save();
      g.rotate(-0.12);
      g.fillStyle = '#f3e7cb';
      g.font = '400 33px Caprasimo,Georgia,serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('HOCKEY', 0, -21);
      g.font = '800 15px Overpass,sans-serif';
      g.fillText('10 CARDS  1 GUM', 0, 4);
      g.restore();
      for (let i = 0; i < 10; i++) {
        const x = e.r(-90, 90),
          z = g.createLinearGradient(x - 9, 0, x + 9, e.r(-9, 9));
        z.addColorStop(0, 'rgba(255,255,255,0)');
        z.addColorStop(0.5, `rgba(255,255,255,${e.r(0.12, 0.42)})`);
        z.addColorStop(1, 'rgba(0,0,0,.12)');
        g.fillStyle = z;
        g.fillRect(x - 9, -110, 18, 250);
      }
    });
    /* and what the pack left of the change */
    // prettier-ignore
    for (const [x, y, R, c, d] of (up ? [[548, 410, 21, '#b9673a', '#8a4524'], [578, 452, 21, '#a95c33', '#7a3c1f'], [560, 356, 27, '#b7bab4', '#83877f']] : [[846, 392, 21, '#b9673a', '#8a4524'], [884, 424, 21, '#a95c33', '#7a3c1f'], [900, 360, 27, '#b7bab4', '#83877f']]) as [number, number, number, string, string][])
    flat(x, y, 0, 1, () => {
      dot(g, 0, 0, R, d);
      g.shadowColor = 'transparent';
      dot(g, -0.8, -1.2, R * 0.88, c);
      dot(g, 1, 2, R * 0.5, d);
      oval(g, -R * 0.3, -R * 0.5, R * 0.42, R * 0.16, 'rgba(255,240,214,.5)', -0.4);
    });
  });
  /* the lamp hangs over the register, and the hand is nearer than all of it */
  q = g.createRadialGradient(W * 0.52, H * 0.34, 40, W * 0.52, H * 0.4, Math.max(W, H) * 0.66);
  q.addColorStop(0, 'rgba(255,206,130,.2)');
  q.addColorStop(0.45, 'rgba(20,9,4,.26)');
  q.addColorStop(1, 'rgba(14,6,3,.82)');
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
}
export class HockeyCard extends Mini<HockeyCardR> {
  private r: ReturnType<typeof room>;
  private hand: Hand;
  private c: Held[];
  private sel = -1;
  private pull = 0;
  private grab = 0;
  private from: [number, number, number] | null = null;
  private gone = -1;
  private goneT = 0;
  private gum = -1;
  private gumT = 0;
  private gumGone = false;
  private looked = new Set<number>();
  private read = new Set<number>();
  private flips = 0;
  private secs = 0;
  private idle = 0;
  private shake = 0;
  private open = 0;
  private stickX = 0;
  private told = false;
  /** size of a card held up, and in the fan */
  private big: number;
  private small: number;
  private botT = 0;
  private bg: HTMLCanvasElement | null = null;
  constructor(private o: HockeyCardO = {}) {
    const r = room([1000, 700], [620, 940]);
    super(r.W, r.H);
    this.r = r;
    this.cls = 'dimmed';
    this.cursor = true;
    this.hand = new Hand(this);
    this.big = r.up ? 452 : 388;
    this.small = r.up ? 280 : 232;
    this.c = (o.cards?.length ? o.cards : [12, 25, 20])
      .slice(0, 5)
      .map((n, i) => ({
        n: cardOf(n).n,
        x: r.W / 2,
        y: r.H + 300,
        rot: (i - 1) * 0.1,
        k: this.small,
        flip: 0,
        to: 0,
        front: layer(this.big, this.big * 1.4, (g, w, h) => cardArt(g, w, h, n)),
        back: null,
        wob: 0,
      }));
    this.help = helpFor(
      [
        ['A D', 'Which one'],
        ['use', 'Turn it over'],
        ['W', 'Pull it out'],
      ],
      [
        ['Stick', 'Which one'],
        ['use', 'Turn it over'],
        ['Stick up', 'Pull it out'],
      ],
      [
        ['Tap', 'Turn it over'],
        ['Drag up', 'Pull it out'],
      ],
    );
  }
  start() {
    if (this.o.on !== 'dark') this.bg = layer(this.r.W, this.r.H, (g) => counter(g, this.r.W, this.r.H, this.r.up), 1);
    else this.cv.style.boxShadow = 'none';
    snd.slide(0.8);
  }
  /** where the fan is held */
  private get pivot(): [number, number] {
    const { W, H, up } = this.r,
      b = this.shake * 9;
    return [
      W / 2 + Math.sin(this.t * 1.1) * 2.5 + Math.sin(this.t * 41) * b,
      H - (up ? 122 : 66) + Math.sin(this.t * 1.7) * 2.5 + b + this.open * 26,
    ];
  }
  private pick(i: number) {
    if (i === this.sel || i < 0 || i >= this.c.length) return;
    const was = this.c[this.sel];
    if (was) was.to = 0;
    this.sel = i;
    this.pull = 0;
    this.idle = 0;
    this.c[i].wob = 1;
    snd.flick();
    const n = this.c[i].n;
    this.looked.add(n);
    this.o.onLook?.(n, 'front', cardOf(n));
  }
  private turn() {
    const c = this.c[this.sel];
    if (!c) return;
    c.back ??= layer(this.big, this.big * 1.4, (g, w, h) => cardBack(g, w, h, c.n));
    c.to = c.to ? 0 : 1;
    this.flips++;
    this.idle = 0;
    snd.turn();
    if (c.to) {
      if (this.gum < 0 && this.o.gum !== false) {
        this.gum = c.n;
        this.gumT = 0;
      }
      this.read.add(c.n);
      this.o.onLook?.(c.n, 'back', cardOf(c.n));
    } else this.o.onLook?.(c.n, 'front', cardOf(c.n));
  }
  /** which card is under the hand; the one held up is on top */
  private under(x: number, y: number) {
    const hit = (i: number) => {
      const c = this.c[i],
        dx = x - c.x,
        dy = y - c.y,
        a = Math.cos(-c.rot) * dx - Math.sin(-c.rot) * dy,
        b = Math.sin(-c.rot) * dx + Math.cos(-c.rot) * dy;
      return Math.abs(a) < c.k / 2 && Math.abs(b) < c.k * 0.7;
    };
    if (this.sel >= 0 && hit(this.sel)) return this.sel;
    for (let i = this.c.length - 1; i >= 0; i--) if (i !== this.sel && hit(i)) return i;
    return -1;
  }
  step(dt: number) {
    const i = E.input,
      h = this.hand,
      { H, up } = this.r;
    this.secs += this.gone < 0 ? dt : 0;
    if (this.t > 0.7 && this.gone < 0) {
      if (this.bot) this.play(dt);
      else {
        h.step(dt);
        this.idle += dt;
        /* keys and stick go from card to card, not across the table */
        const sx = Math.abs(i.mx) > 0.5 ? Math.sign(i.mx) : 0;
        if (sx && sx !== this.stickX) this.pick(this.sel < 0 ? (sx < 0 ? 0 : this.c.length - 1) : clamp(this.sel + sx, 0, this.c.length - 1));
        this.stickX = sx;
        if (h.keys) h.to(this.r.W / 2, H * 0.42);
        const at = this.under(h.x, h.y);
        if (h.hit) {
          if (!h.keys && at >= 0 && at !== this.sel) this.pick(at);
          else if (this.sel >= 0) this.from = [h.x, h.y, this.t];
          else this.pick(at >= 0 ? at : this.c.length >> 1);
        } else if (!h.down && !h.keys && i.dev !== 'touch' && at >= 0 && at !== this.sel && this.idle > 0.12) this.pick(at);
        if (!h.down && !this.from && this.sel < 0 && this.t > 2.6) this.pick(this.c.length >> 1);
        /* a pull is a drag upwards; a sideways one goes to the next card; a short one turns it over */
        let k = 0;
        if (this.from && h.down) {
          const dx = h.x - this.from[0];
          k = (this.from[1] - h.y) / (H * 0.17);
          if (Math.abs(dx) > this.big * 0.3 && k < 0.3) {
            this.pick(clamp(this.sel - Math.sign(dx), 0, this.c.length - 1));
            this.from = null;
          }
        }
        if (this.from && !h.down) {
          if (this.t - this.from[2] < 0.45 && this.pull < 0.25) this.turn();
          this.from = null;
        }
        if (i.my > 0.5) this.pull = Math.min(1.02, this.pull + dt * (1.5 - this.pull * 0.9));
        else this.pull = k > 0.06 ? damp(this.pull, clamp(k, 0, 1.02), 16, dt) : damp(this.pull, 0, 12, dt);
      }
      if (this.pull > 0.16 && !this.told) {
        this.told = true;
        if (this.sel >= 0) this.o.onPull?.(this.c[this.sel].n);
      }
      if (this.pull > 0.1 && Math.random() < dt * 9 * this.pull) snd.rub(0.5 + this.pull, 1100 + this.pull * 1400);
      if (this.pull >= 0.99 && this.sel >= 0) this.take();
    }
    this.grab = damp(this.grab, this.pull > 0.04 || this.gone >= 0 ? 1 : 0, 14, dt);
    this.shake = damp(this.shake, this.gone < 0 ? smooth(0.35, 1, this.pull) * 0.55 : 0, 9, dt);
    this.open = damp(this.open, this.gone >= 0 ? 1 : 0, 5, dt);
    /* where each of them wants to be */
    const [px, py] = this.pivot,
      n = this.c.length,
      s = this.sel;
    this.c.forEach((c, j) => {
      const f = j - (n - 1) / 2;
      let x: number, y: number, rot: number, k: number;
      if (this.t < 0.12) return;
      if (j === this.gone) {
        this.goneT += dt;
        x = this.r.W / 2;
        y = H * (up ? 0.4 : 0.46) - 10;
        rot = 0.02;
        k = this.big * 1.04;
        c.to = 0;
      } else if (j === s && this.gone < 0) {
        const nudge = this.idle > 11 && this.flips ? Math.max(0, Math.sin((this.idle - 11) * 5)) * Math.max(0, 1 - ((this.idle - 11) % 6)) * 16 : 0;
        x = this.r.W / 2;
        y = (up ? H * 0.42 : this.big * 0.7 + 24) - this.pull * H * 0.085 - nudge;
        rot = f * 0.03 + Math.sin(this.t * 0.9) * 0.006;
        k = this.big;
      } else {
        const g =
            s < 0 || this.gone >= 0 ? f * (n > 3 ? 0.24 : 0.31) * (1 - this.open * 0.55) : (j - s) * 0.14 + Math.sign(j - s) * (up ? 0.36 : 0.46),
          D = this.small * (s < 0 || this.gone >= 0 ? 1.02 : 1.1) + this.pull * 12;
        rot = g + this.shake * Math.sin(this.t * 37 + j) * 0.03;
        x = px + Math.sin(g) * D;
        y = py - Math.cos(g) * D - this.pull * 14;
        k = this.small;
      }
      const v = this.t < 1 ? 7 : 13;
      c.x = damp(c.x, x, v, dt);
      c.y = damp(c.y, y, v, dt);
      c.rot = damp(c.rot, rot, v, dt);
      c.k = damp(c.k, k, v, dt);
      c.wob = damp(c.wob, 0, 5, dt);
      /* a corner lifts by itself if nobody thinks of turning it over */
      const peek =
        j === s && !this.flips && this.gone < 0 && this.idle > 4
          ? 0.13 * Math.max(0, Math.sin((this.idle - 4) * 2.4)) * (this.idle % 5 < 2.7 ? 1 : 0)
          : 0;
      c.flip = damp(c.flip, c.to || peek, c.to || c.flip > 0.2 ? 11 : 6, dt);
    });
    if (this.gum >= 0 && !this.gumGone) {
      this.gumT += dt;
      if (this.gumT > 1.05) {
        this.gumGone = true;
        snd.snap(0.8);
        this.o.onGum?.();
      }
    } else if (this.gumGone) {
      const a = this.gumT;
      this.gumT += dt;
      for (const q of [1.75, 2.25, 2.8, 3.3]) if (a < q && this.gumT >= q) (snd.crunch(q < 2 ? 1 : 0.55), (this.shake = 0.12));
    }
    if (this.gone >= 0 && this.goneT > 1.5 && !this.ended) {
      const card = cardOf(this.c[this.gone].n);
      this.win(
        { n: card.n, card, looked: [...this.looked], read: [...this.read], flips: this.flips, gum: this.gumGone, secs: Math.round(this.secs) },
        0.1,
      );
    }
  }
  private take() {
    this.gone = this.sel;
    this.goneT = 0;
    this.shake = 0.7;
    this.c[this.gone].to = 0;
    snd.snap(1.1);
    const n = this.c[this.gone].n;
    this.o.onPick?.(n, cardOf(n));
  }
  /** the test player looks at two, turns one over, reads it, and takes it */
  private play(dt: number) {
    const was = this.botT,
      a = (this.botT += dt),
      at = (t: number) => was < t && a >= t;
    if (this.sel < 0) this.pick(0);
    if (at(1.5)) this.pick(Math.min(1, this.c.length - 1));
    if (at(2.6) && !this.flips) this.turn();
    if (a > 5.8) this.pull = Math.min(1, this.pull + dt * 1.1);
  }
  /** a sentence for somebody who does not know what to do now */
  hint() {
    return this.flips ? 'Pull one of them out of his hand.' : 'There is something on the back, too.';
  }
  /** the next right place, in units of the canvas: x, y and how big it is */
  spot(): [number, number, number] | null {
    const c = this.c[this.sel < 0 ? this.c.length >> 1 : this.sel];
    return this.gone >= 0 ? null : [c.x, c.y, c.k * 0.62];
  }
  draw(g: G) {
    const { W, H, up } = this.r,
      [px, py] = this.pivot,
      hk = up ? 1.12 : 0.94;
    const enter = smooth(0, 0.75, this.t),
      hy = py + (1 - enter) * 380;
    g.save();
    if (this.bg) {
      box(g, 0, 0, W, H, 14);
      g.clip();
      g.drawImage(this.bg, 0, 0, W, H);
    }
    g.save();
    g.translate(px, hy);
    g.scale(hk, hk);
    fanHand(g, 'behind', { open: this.open });
    g.restore();
    this.c.forEach((c, j) => j !== this.sel && this.card(g, c));
    const s = this.c[this.sel],
      thumb = () => {
        g.save();
        g.translate(px, hy);
        g.scale(hk, hk);
        fanHand(g, 'front', { open: this.open, note: this.o.note ?? 'BULB' });
        g.restore();
      };
    if (s && this.gone >= 0) thumb();
    if (s) {
      /* her hand takes the edge of it */
      const e = this.grab,
        gx = s.x + s.k / 2 - 12 + (1 - e) * 420,
        gy = s.y - s.k * (up ? 0.36 : 0.2) + (1 - e) * 60;
      if (e > 0.02) {
        g.save();
        g.translate(gx, gy);
        g.scale(up ? 0.98 : 0.9, up ? 0.98 : 0.9);
        pinchHand(g, 'behind', { open: 1 - e });
        g.restore();
      }
      this.card(g, s);
      if (e > 0.02) {
        g.save();
        g.translate(gx, gy);
        g.scale(up ? 0.98 : 0.9, up ? 0.98 : 0.9);
        pinchHand(g, 'front', { open: 1 - e });
        g.restore();
      }
    }
    if (!(s && this.gone >= 0)) thumb();
    this.snatch(g, up);
    g.restore();
  }
  /** his other hand is quicker than you */
  private snatch(g: G, up: boolean) {
    const c = this.c.find((x) => x.n === this.gum);
    if (!c || this.gumT < 0.62 || this.gumT > 1.75) return;
    const k = this.gumGone ? smooth(1.05, 1.6, this.gumT) : 1 - smooth(0.62, 1.05, this.gumT),
      [x, y] = this.gumAt(c);
    g.save();
    g.translate(lerp(x - c.k * 0.3, -340, k * k), lerp(y + 14, y + 200, k));
    g.rotate(0.1 + k * 0.3);
    g.scale(up ? -0.86 : -0.78, up ? 0.86 : 0.78);
    pinchHand(g, 'behind', { s: SKIN.toby, dirt: 0.8 });
    if (this.gumGone) {
      g.save();
      g.scale(-1, 1);
      this.slab(g, 60, 0, c.k * 0.62, c.k * 0.21);
      g.restore();
    }
    pinchHand(g, 'front', {
      s: SKIN.toby,
      dirt: 0.8,
      sleeve: { c: '#e9e3d2', stripes: ['#1f5c46', '#d9a032', '#1f5c46'], ink: '#4a4334', rib: true },
    });
    g.restore();
  }
  private gumAt(c: Held): [number, number] {
    return [c.x - c.k * 0.02, c.y + c.k * 0.27];
  }
  private slab(g: G, x: number, y: number, w: number, h: number) {
    g.save();
    g.translate(x, y);
    g.shadowColor = 'rgba(40,10,10,.4)';
    g.shadowBlur = 7;
    g.shadowOffsetY = 3;
    box(g, -w / 2, -h / 2, w, h, 4);
    g.fillStyle = '#e79aa0';
    g.fill();
    g.shadowColor = 'transparent';
    g.save();
    g.clip();
    g.fillStyle = 'rgba(255,255,255,.32)';
    g.fillRect(-w / 2, -h / 2, w, h * 0.16);
    g.fillStyle = 'rgba(120,40,50,.22)';
    g.fillRect(-w / 2, h * 0.36, w, h * 0.2);
    const r = rng(8);
    for (let i = 0; i < 90; i++) dot(g, r.r(-w / 2, w / 2), r.r(-h / 2, h / 2), r.r(0.6, 2.2), 'rgba(255,246,246,.55)');
    for (let i = 1; i < 5; i++) {
      g.fillStyle = 'rgba(150,60,70,.3)';
      g.fillRect(-w / 2 + (w * i) / 5, -h / 2, 2, h);
    }
    g.restore();
    g.lineWidth = 2.6;
    g.strokeStyle = '#8d4a4e';
    g.stroke();
    g.restore();
  }
  private card(g: G, c: Held) {
    const w = c.k,
      h = c.k * 1.4,
      a = c.flip * PI,
      cs = Math.cos(a),
      back = cs < 0;
    g.save();
    g.translate(c.x, c.y);
    g.rotate(c.rot + c.wob * Math.sin(this.t * 34) * 0.018);
    /* it turns about its long middle, a little nearer in the middle of the turn */
    const near = 1 + 0.05 * Math.sin(a);
    g.transform(Math.max(0.02, Math.abs(cs)) * near, Math.sin(a) * 0.06 * (back ? -1 : 1), 0, near, 0, 0);
    g.shadowColor = 'rgba(4,6,10,.55)';
    g.shadowBlur = 20;
    g.shadowOffsetY = 9;
    g.fillStyle = '#e9dfc6';
    g.fillRect(-w / 2, -h / 2, w, h);
    g.shadowColor = 'transparent';
    const im = back ? c.back : c.front;
    if (im) g.drawImage(im, -w / 2, -h / 2, w, h);
    if (back && c.n === this.gum) {
      const y = w * 0.27;
      if (!this.gumGone) this.slab(g, -w * 0.02, y, w * 0.62, w * 0.21);
      else {
        /* it leaves its powder */
        g.fillStyle = 'rgba(240,200,204,.34)';
        g.fillRect(-w * 0.33, y - w * 0.105, w * 0.62, w * 0.21);
        const r = rng(3);
        for (let i = 0; i < 40; i++) oval(g, r.r(-w * 0.36, w * 0.32), y + r.r(-w * 0.13, w * 0.13), r.r(1, 4), r.r(1, 3), 'rgba(250,226,228,.5)');
      }
    }
    /* the light slides over it as it turns */
    const L = Math.sin(a);
    if (L > 0.02) {
      g.fillStyle = back ? `rgba(20,12,6,${0.32 * L})` : `rgba(255,246,220,${0.3 * L})`;
      g.fillRect(-w / 2, -h / 2, w, h);
    }
    g.restore();
  }
}
