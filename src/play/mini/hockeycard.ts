// Three hockey cards fanned in a small dirty hand. Turn them over, read about people who never existed, and pull one out. He does not let go at once.
import { Mini } from '../../story/mini';
import { E } from '../../core/engine';
import { clamp, damp, lerp, rng, smooth, PI } from '../../core/util';
import { cardArt, cardBack, cardOf, type Card } from './cards';
import { fanHand, pinchHand } from './h1-hands';
import { box, dot, Hand, helpFor, layer, oval, press, room, SKIN, snd, type G } from './h1-kit';
export interface HockeyCardO {
  /** two to five cards, by number (1 to 30) */
  cards?: number[];
  /** a slab of gum sticks to the back of the first one you turn over, for about a second */
  gum?: boolean;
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
  constructor(private o: HockeyCardO = {}) {
    const r = room([1000, 650], [620, 940]);
    super(r.W, r.H);
    this.r = r;
    this.cls = 'dimmed';
    this.cursor = true;
    this.hand = new Hand(this);
    this.big = r.up ? 452 : 408;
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
    snd.slide(0.8);
  }
  /** where the fan is held */
  private get pivot(): [number, number] {
    const { W, H, up } = this.r,
      b = this.shake * 9;
    return [
      W / 2 + Math.sin(this.t * 1.1) * 2.5 + Math.sin(this.t * 41) * b,
      H - (up ? 122 : 88) + Math.sin(this.t * 1.7) * 2.5 + b + this.open * 26,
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
        y = H * (up ? 0.4 : 0.47) - 10;
        rot = 0.02;
        k = this.big * 1.04;
        c.to = 0;
      } else if (j === s && this.gone < 0) {
        const nudge = this.idle > 11 && this.flips ? Math.max(0, Math.sin((this.idle - 11) * 5)) * Math.max(0, 1 - ((this.idle - 11) % 6)) * 16 : 0;
        x = this.r.W / 2;
        y = Math.min(H * (up ? 0.42 : 0.455), H - this.big * 0.7 - 24) - this.pull * H * 0.085 - nudge;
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
    if (this.gone >= 0 && this.goneT > (this.bot ? 0 : 1.5) && !this.ended) {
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
  /** the test player looks at two, turns one over, and takes it */
  private play(dt: number) {
    this.botT += dt;
    const a = this.botT;
    if (this.sel < 0) this.pick(0);
    else if (this.flips === 0 && a > 0.4) (this.pick(Math.min(1, this.c.length - 1)), this.turn());
    else if (a > 0.9) this.pull = Math.min(1, this.pull + dt * 2);
  }
  draw(g: G) {
    const { W, H, up } = this.r,
      [px, py] = this.pivot,
      hk = up ? 1.12 : 0.94;
    const enter = smooth(0, 0.75, this.t),
      hy = py + (1 - enter) * 380;
    g.save();
    /* lamplight on whatever is behind */
    const q = g.createRadialGradient(W / 2, H * 0.45, 60, W / 2, H * 0.5, W * 0.6);
    q.addColorStop(0, 'rgba(255,206,130,.12)');
    q.addColorStop(1, 'rgba(255,206,130,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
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
