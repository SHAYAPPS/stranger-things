// WREN. A glass case in the History Room: four things from her mother's kitchen, and every card stands under the wrong one, and is sure of itself.
// Slide the glass open and put the cards where they belong. A thing that is called by its name again says thank you.
import { E } from '../../core/engine';
import { smooth } from '../../core/util';
import {
  Bench,
  arrow,
  bake,
  box,
  brushed,
  clamp,
  damp,
  fibres,
  glow,
  ink,
  lerp,
  noise2,
  poolOf,
  ring,
  rng,
  screw,
  shadow,
  snd,
  thing,
  wood,
  words,
  CP,
  INK,
  OV,
  PI,
  TAU,
  type G,
  type Pts,
} from './bench';
import { THINGS, mitten, type Thing } from './things';
export interface LabelsOpts {
  /** two to four things by id, from left to right (`THINGS` in things.ts has sixteen). Put both twins of a pair in */
  things?: string[];
  /** other words for a card */
  cards?: Record<string, { t?: string; b?: string }>;
  sign?: string;
  /** on the brass strip below */
  plate?: string;
  /** what hangs at the back, and nobody has looked at: 'lone' a child's mitten; 'pair' she has the other one with her; false nothing */
  mitten?: 'lone' | 'pair' | false;
  mittenCard?: { t: string; b: string };
  onOpen?: () => void;
  /** she has had time to read the card `id`, which stands under the thing `under` */
  onRead?: (id: string, under: string) => void;
  onWrong?: (card: string, under: string) => void;
  /** `n` = how many are right now */
  onRight?: (id: string, n: number) => void;
  onAll?: () => void;
  onMitten?: (pair: boolean) => void;
}
export interface LabelsOut {
  /** cards put down somewhere else, and how many of those were wrong again */
  moves: number;
  wrong: number;
  /** the first one that was right */
  first: string;
  /** the cards she read before she touched any of them */
  read: string[];
  /** the mitten was there, and she left the other one with it */
  mitten: 'lone' | 'pair' | false;
  secs: number;
}
interface Place {
  x: number;
  /** the floor the thing stands on, and the middle of its card */
  y: number;
  cy: number;
}
/* Wren's coat: oatmeal tweed, a wine-red edge, wooden buttons (src/actors/cast.ts) */
const SKIN = '#e6c2ad',
  TWEED = '#bda988',
  WINE = '#6e2a33',
  FLECKS = ['rgba(92,66,40,.34)', 'rgba(255,246,222,.4)', 'rgba(110,42,51,.3)', 'rgba(66,74,62,.28)'];
export class Labels extends Bench<LabelsOut> {
  st: 'glass' | 'sort' | 'look' | 'close' = 'glass';
  at = 0;
  readonly list: Thing[];
  /** which card stands at each place */
  slot: number[] = [];
  /** 0 shut, 1 open */
  open = 0;
  hold = -1;
  private from = -1;
  private stick = false;
  private pressT = 0;
  private pressX = 0;
  private pressY = 0;
  private foc = 0;
  private rep = 0;
  private hov = -1;
  private hovT = 0;
  private card: { x: number; y: number; r: number; s: number }[] = [];
  private joy: number[] = [];
  private glad: number[] = [];
  private right: boolean[] = [];
  private moves = 0;
  private wrong = 0;
  private first = '';
  private readSet: string[] = [];
  private allT = -1;
  private sun = 0;
  private near = 0;
  private second = 0;
  /** a thing that moves because somebody touched it, or because it is tired of waiting */
  private shy = { i: -1, k: 0 };
  private swing = 0;
  private todo: { t: number; f: () => void }[] = [];
  private places: Place[] = [];
  private cw: number;
  private ch: number;
  private size: number;
  private inn: number[];
  private bg: Record<string, HTMLCanvasElement> = {};
  private hand = { x: 480, y: 640, k: 0, on: 0 };
  private simT = 0;
  private idle = 0;
  constructor(public o: LabelsOpts = {}) {
    super([960, 600], [460, 720]);
    const t = this.tall;
    this.list = (o.things ?? ['churn', 'pot', 'washer', 'pail']).slice(0, 4).map((i) => ({ ...THINGS[i], ...o.cards?.[i] }));
    const n = this.list.length;
    /* everybody stands under the name of his twin. Somebody without one gets what is left */
    this.slot = this.list.map((a) => this.list.findIndex((b) => b.id === a.twin));
    const lost = this.slot.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0);
    lost.forEach((i, k) => (this.slot[i] = lost[(k + 1) % lost.length]));
    this.inn = t ? [20, 46, 420, 640] : [44, 58, 872, 500];
    this.size = t ? 0.86 : n > 3 ? 1.16 : 1.24;
    this.cw = t ? 202 : 206;
    this.ch = t ? 100 : 104;
    for (let i = 0; i < n; i++) {
      if (t) {
        const row = i >> 1,
          one = n === 2 || (n === 3 && row === 1);
        const r = n === 2 ? i : row;
        this.places.push({ x: one ? 230 : i % 2 ? 336 : 124, y: 234 + r * 312, cy: 292 + r * 312 });
      } else this.places.push({ x: 44 + (872 * (i + 0.5)) / n, y: 438, cy: 500 });
    }
    this.card = this.list.map((_, c) => {
      const p = this.places[this.slot.indexOf(c)];
      return { x: p.x, y: p.cy, r: this.crook(c), s: 1 };
    });
    this.joy = this.list.map(() => 0);
    this.glad = this.list.map(() => 0);
    this.right = this.list.map(() => false);
    this.cursor = false;
    /* the hand begins where the glass wants to be pushed, and leaves the girl in it alone */
    [this.cx, this.cy] = t ? [398, 366] : [846, 322];
    this.help0();
  }
  private crook(c: number) {
    return [0.045, -0.055, 0.035, -0.04][c % 4];
  }
  private help0() {
    if (this.st === 'glass') this.keys([['use', 'Slide the glass']], [['Drag', 'Slide the glass']], undefined, ['It slides to the left.']);
    else if (this.st === 'sort')
      this.keys(
        [
          ['Mouse', 'Move a card'],
          ['A+D', 'Choose'],
          ['use', 'Take, put down'],
        ],
        [['Drag', 'Take a card to its thing']],
        [
          ['Left stick', 'Choose'],
          ['use', 'Take, put down'],
        ],
        ['Read the small print. Only one of them could have done that.', 'Take a card to the thing it belongs to. The two change places.'],
      );
    else this.keys([]!, [], []);
  }
  private to(st: typeof this.st) {
    this.st = st;
    this.at = 0;
    this.idle = 0;
    this.help0();
  }
  private later = (t: number, f: () => void) => void this.todo.push({ t: this.t + t, f });
  // ---- every step
  play(dt: number) {
    this.at += dt;
    this.idle += dt;
    if (this.bot) this.robot(dt);
    if (this.todo.length) {
      const now = this.todo.filter((q) => q.t <= this.t);
      this.todo = this.todo.filter((q) => q.t > this.t);
      for (const q of now) q.f();
    }
    this.swing = damp(this.swing, 0, 1.1, dt);
    this.shy.k = Math.max(0, this.shy.k - dt / 0.7);
    if (this.st === 'glass') this.glass(dt);
    else if (this.st === 'sort') this.sort(dt);
    else if (this.st === 'look') this.look(dt);
    else if (this.st === 'close') {
      this.near = damp(this.near, 0, 7, dt);
      if (this.at > 0.35) this.open = Math.max(0, this.open - dt * 1.5);
      if (this.open <= 0 && !this.ended) {
        snd.clunk({ v: 0.6, r: 1.7 });
        this.win(
          {
            moves: this.moves,
            wrong: this.wrong,
            first: this.first,
            read: this.readSet,
            mitten: this.o.mitten === undefined ? 'lone' : this.o.mitten,
            secs: Math.round(this.t),
          },
          0.9,
        );
      }
    }
    this.sun = damp(this.sun, this.st === 'look' || (this.allT > 0 && this.t - this.allT > 1.2) ? 1 : 0, 2.4, dt);
    this.list.forEach((_, i) => {
      if (this.right[i]) {
        this.joy[i] = Math.min(1, this.joy[i] + dt / 1.25);
        this.glad[i] = damp(this.glad[i], 1, 4, dt);
      }
    });
    /* cards go where they belong, or where the hand is */
    this.card.forEach((c, i) => {
      const held = this.hold === i,
        s = this.slot.indexOf(i),
        p = this.places[s];
      let x = p.x,
        y = p.cy,
        r = this.right[s] ? 0 : this.crook(i),
        k = this.hov === s && !this.right[s] ? 1.07 : 1;
      if (held) {
        x = this.hand.x;
        y = this.hand.y - this.ch * 0.36;
        r = clamp((x - c.x) * 0.006, -0.16, 0.16) - 0.03;
        k = this.tall ? 1.1 : 1.14;
      }
      const v = held ? 24 : 13;
      c.x = damp(c.x, x, v, dt);
      c.y = damp(c.y, y, v, dt);
      c.r = damp(c.r, r, 10, dt);
      c.s = damp(c.s, k, 12, dt);
    });
    const h = this.hand,
      show = this.st === 'sort' || (this.st === 'glass' && !this.byKeys) ? (E.input.dev === 'touch' && !this.held && this.hold < 0 ? 0 : 1) : 0;
    h.on = damp(h.on, show, 9, dt);
    h.k = damp(h.k, this.hold >= 0 || (this.st === 'glass' && this.held) ? 1 : 0, 14, dt);
  }
  private dragX: number | null = null;
  private glass(dt: number) {
    this.hand.x = this.byKeys ? this.W * 0.86 : this.cx;
    this.hand.y = this.byKeys ? this.H * 0.5 : this.cy;
    if (this.click && !E.input.locked) this.dragX = this.cx;
    if (this.dragX !== null) {
      const d = this.dragX - this.cx;
      if (d > 6) this.push(clamp(d / (this.W * 0.42)));
      if (!this.held) {
        if (Math.abs(d) < 10 || this.open > 0.2) this.go = true;
        this.dragX = null;
      }
    }
    if (E.input.hit.has('use') || this.move[0] < -0.6) this.go = true;
    if (this.go) this.push(Math.min(1, this.open + dt * 1.45));
    if (this.open > 0.985) {
      this.open = 1;
      snd.clunk({ v: 0.6, r: 1.3 });
      this.swing = 1;
      this.o.onOpen?.();
      this.to('sort');
    }
  }
  private go = false;
  private rub = 0;
  private push(to: number) {
    if (to <= this.open) return;
    this.rub += to - this.open;
    if (this.rub > 0.16) {
      this.rub = 0;
      snd.squeak({ v: 0.9, len: 0.13, r: 0.5 + 0.35 * to });
    }
    if (this.open === 0) snd.slide({ v: 1.1, len: 0.7, r: 0.6 });
    this.open = to;
  }
  // ---- the cards
  private under(x: number, y: number, slack = 1) {
    let best = -1,
      bd = 1e9;
    this.places.forEach((p, i) => {
      const dx = Math.abs(x - p.x),
        top = p.y - 200 * this.size,
        inside = dx < this.cw * 0.56 * slack && y > (this.hold >= 0 ? top : p.cy - this.ch * 0.6 * slack) && y < p.cy + this.ch * 0.62 * slack;
      if (inside && dx < bd) ((bd = dx), (best = i));
    });
    return best;
  }
  private take(i: number) {
    if (this.right[i] || this.hold >= 0) return false;
    this.hold = this.slot[i];
    this.from = i;
    this.idle = 0;
    snd.slide({ v: 0.6, len: 0.1, r: 1.5 });
    snd.tick({ v: 0.6, r: 1.2 });
    return true;
  }
  private put(i: number) {
    const c = this.hold,
      a = this.from;
    this.hold = -1;
    this.stick = false;
    this.idle = 0;
    snd.tick({ v: 0.9, r: 0.8 });
    snd.knock({ v: 0.35, r: 2.6 });
    if (i < 0 || i === a || this.right[i]) return;
    this.slot[a] = this.slot[i];
    this.slot[i] = c;
    this.moves++;
    snd.slide({ v: 0.5, len: 0.2, r: 1.3 });
    let ok = 0;
    for (const j of [i, a])
      if (this.slot[j] === j && !this.right[j]) {
        ok++;
        const n = ok;
        this.later(0.18 + (n - 1) * 0.75, () => this.thank(j));
      }
    if (!ok) {
      this.wrong++;
      this.o.onWrong?.(this.list[c].id, this.list[i].id);
    }
  }
  /** it is called by its name */
  private thank(i: number) {
    if (this.right[i]) return;
    this.right[i] = true;
    this.first ||= this.list[i].id;
    this.list[i].voice(this.later);
    const n = this.right.filter(Boolean).length;
    this.o.onRight?.(this.list[i].id, n);
    if (n === this.list.length) {
      this.allT = this.t;
      this.o.onAll?.();
    }
  }
  private sort(dt: number) {
    if (this.idle > 13 && this.allT < 0) {
      /* the card that stands wrong, and the thing it belongs to, both at once */
      const c = this.hold >= 0 ? this.hold : this.slot.find((c, i) => c !== i);
      this.idle -= 4.5;
      if (c !== undefined) {
        this.shy = { i: c, k: 1 };
        for (const q of [0, 0.16]) this.later(q, () => snd.knock({ v: 0.5, r: 1.5 - q }));
        if (this.hold < 0) this.card[c].r += 0.16;
      }
    }
    if (this.allT > 0) {
      this.hov = -1;
      if (this.t - this.allT > (this.o.mitten === false ? 1.6 : 2.1)) this.to(this.o.mitten === false ? 'close' : 'look');
      return;
    }
    const n = this.list.length,
      h = this.hand;
    /* keys: a place at a time */
    const m = this.move,
      L = Math.hypot(m[0], m[1]);
    if (this.byKeys && L > 0.45) {
      if (this.rep <= 0) {
        const d = Math.abs(m[0]) > Math.abs(m[1]) ? [Math.sign(m[0]), 0] : [0, -Math.sign(m[1])],
          p = this.places[this.foc];
        let best = -1,
          bd = 1e9;
        this.places.forEach((q, i) => {
          const u = (q.x - p.x) * d[0] + (q.y - p.y) * d[1],
            v = Math.abs((q.x - p.x) * d[1]) + Math.abs((q.y - p.y) * d[0]);
          if (u > 20 && u + v * 2 < bd) ((bd = u + v * 2), (best = i));
        });
        if (best < 0 && d[0]) best = (this.foc + d[0] + n) % n;
        if (best >= 0 && best !== this.foc) {
          this.foc = best;
          snd.tick({ v: 0.35, r: 1.4 });
        }
        this.rep = 0.26;
      }
      this.rep -= dt;
    } else this.rep = 0;
    if (this.byKeys || this.bot) {
      const p = this.places[this.foc];
      h.x = damp(h.x, p.x + 18, 13, dt);
      h.y = damp(h.y, p.cy + (this.hold >= 0 ? 6 : this.ch * 0.42), 13, dt);
      this.hover(this.foc, dt);
      if (E.input.hit.has('use')) {
        if (this.hold < 0) this.take(this.foc);
        else this.put(this.foc);
      }
      return;
    }
    h.x = this.cx;
    h.y = this.cy;
    if (this.click && this.hold < 0 && this.under(this.cx, this.cy) < 0) {
      /* she touches it. It says on the sign that one does not */
      const i = this.places.findIndex((p) => Math.abs(this.cx - p.x) < 88 * this.size && this.cy > p.y - 190 * this.size && this.cy < p.y);
      if (i >= 0) {
        this.shy = { i, k: 1 };
        this.swing = 1.6;
        snd.clunk({ v: 0.45, r: 1.9 });
        snd.squeak({ v: 0.6, len: 0.3, r: 0.4 });
      }
    }
    const at = this.under(this.cx, this.cy, this.hold >= 0 ? 1.25 : 1);
    this.hover(at, dt);
    if (at >= 0) this.foc = at;
    this.pressT += dt;
    if (this.click) {
      if (this.hold >= 0) this.put(this.under(this.cx, this.cy, 1.25));
      else if (at >= 0 && this.take(at)) {
        this.stick = E.input.locked;
        this.pressT = 0;
        this.pressX = this.cx;
        this.pressY = this.cy;
      }
    } else if (this.hold >= 0 && !this.stick && !this.held) {
      /* let go. A short click leaves it in the hand, until the next one */
      if (this.pressT < 0.3 && Math.hypot(this.cx - this.pressX, this.cy - this.pressY) < 14) this.stick = true;
      else this.put(this.under(this.cx, this.cy, 1.25));
    }
  }
  private hover(i: number, dt: number) {
    if (i !== this.hov) {
      this.hov = i;
      this.hovT = 0;
      if (i >= 0 && !this.right[i] && this.hold < 0) snd.tick({ v: 0.22, r: 1.8 });
    }
    if (i < 0 || this.hold >= 0) return;
    this.hovT += dt;
    if (this.hovT > 0.9 && this.hovT - dt <= 0.9) {
      const c = this.list[this.slot[i]].id;
      if (!this.moves && !this.readSet.includes(c)) this.readSet.push(c);
      this.o.onRead?.(c, this.list[i].id);
    }
  }
  // ---- what hangs at the back
  private look(dt: number) {
    const was = this.near;
    if (this.at > 0.55) this.near = damp(this.near, 1, 4.2, dt);
    if (was < 0.5 && this.near >= 0.5) {
      this.o.onMitten?.(this.o.mitten === 'pair');
      snd.pluck({ v: 0.5, hz: 523, len: 0.9 });
      snd.pluck({ v: 0.4, hz: 659, len: 1.1 });
    }
    if (this.o.mitten === 'pair' && this.at > 2.6) {
      const w = this.second;
      this.second = Math.min(1, this.second + dt / 1.1);
      if (w < 0.86 && this.second >= 0.86) {
        snd.slide({ v: 0.7, len: 0.25, r: 0.6 });
        for (const [i, hz] of [523, 659, 784].entries()) this.later(i * 0.09, () => snd.pluck({ v: 0.55, hz, len: 1.4 }));
      }
    }
    const min = this.o.mitten === 'pair' ? 4.6 : 2.4;
    if ((this.at > min && this.press) || this.at > min + 4.2 || (this.bot && this.at > min)) this.to('close');
  }
  /** the test player */
  private robot(dt: number) {
    this.simT += dt;
    if (this.st === 'glass' && this.at > 0.6) this.go = true;
    if (this.st !== 'sort' || this.allT > 0 || this.simT < 0.55) return;
    this.simT = 0;
    if (this.hold < 0) {
      const i = this.slot.findIndex((c, j) => c !== j);
      if (i < 0) return;
      this.foc = i;
      this.take(i);
    } else if (this.foc !== this.hold) this.foc = this.hold;
    else this.put(this.foc);
  }
  // ---- how it looks
  paint(g: G) {
    const { W, H } = this;
    this.bg.back ??= this.bake(W, H, (k) => this.back(k));
    this.bg.front ??= this.bake(W, H, (k) => this.front(k));
    g.drawImage(this.bg.back, 0, 0, W, H);
    this.sunlight(g);
    /* what nobody has looked at */
    if (this.o.mitten !== false) {
      const [x, y, s] = this.nail();
      g.save();
      g.translate(x, y);
      g.rotate(0.08);
      g.scale(s, s);
      shadow(g, 8, 14, 60, 80, 0.4);
      g.globalAlpha = 1 - this.near;
      mitten(g);
      g.fillStyle = `rgba(40,42,34,${0.42 * (1 - this.sun)})`;
      g.globalCompositeOperation = 'source-over';
      g.restore();
      screw(g, x - 1, y - 58 * s, 3.4, 0.4);
    }
    this.list.forEach((t, i) => this.piece(g, t, i));
    /* the cards, the one in the hand last */
    const order = this.card.map((_, i) => i).sort((a, b) => (a === this.hold ? 1 : 0) - (b === this.hold ? 1 : 0));
    this.places.forEach((p, i) => {
      if (this.hold >= 0 && this.from === i) {
        /* it has stood there for a long time */
        g.fillStyle = 'rgba(255,248,226,.32)';
        g.fillRect(p.x - this.cw / 2 + 4, p.cy + this.ch * 0.36, this.cw - 8, 15);
      }
    });
    for (const i of order) if (i !== this.hold) this.paper(g, i);
    if (this.hold < 0 || !this.byKeys) this.pane(g);
    g.drawImage(this.bg.front, 0, 0, W, H);
    this.board(g);
    if (this.hold >= 0) {
      if (this.byKeys) this.pane(g);
      const p = this.places[this.byKeys || this.bot ? this.foc : Math.max(0, this.under(this.cx, this.cy, 1.25))];
      if (this.under(this.cx, this.cy, 1.25) >= 0 || this.byKeys || this.bot) {
        g.save();
        g.strokeStyle = 'rgba(255,236,190,.8)';
        g.lineWidth = 3;
        g.setLineDash([9, 8]);
        g.lineDashOffset = -this.t * 18;
        g.beginPath();
        g.roundRect(p.x - this.cw / 2 - 5, p.cy - this.ch / 2 - 5, this.cw + 10, this.ch + 10, 6);
        g.stroke();
        g.restore();
      }
      this.paper(g, this.hold);
    }
    this.fingers(g);
    if (this.glows > 0 && this.st === 'sort') {
      /* a card that stands wrong, and the thing it belongs to */
      const c = this.hold >= 0 ? this.hold : this.slot.find((c, i) => c !== i);
      if (c !== undefined) {
        const q = this.places[this.slot.indexOf(c)];
        if (q && this.hold < 0) glow(g, q.x, q.cy, 105 * this.size + 20, this.glows);
        glow(g, this.places[c].x, this.places[c].y - 95 * this.size, 150 * this.size + 20, this.glows);
      }
    }
    if (this.near > 0.01) this.close(g);
    if (this.st === 'glass' && !this.go && this.at > 0.8 && this.open < 0.05) {
      const x = this.tall ? 392 : 872,
        y = this.tall ? 366 : 320;
      g.save();
      const s = 8 * Math.sin(this.t * 4.6);
      arrow(g, [x - 30 - s, y], [x - 130 - s, y], { w: 14, col: 'rgba(20,14,8,.75)', head: 27, seed: 3 });
      arrow(g, [x - 30 - s, y], [x - 128 - s, y], { w: 7, col: '#ffe9c4', head: 22, seed: 3 });
      if (this.glows > 0) glow(g, x - 80 - s, y, 110, this.glows);
      g.restore();
    }
    this.bg.pool ??= this.bake(W, H, (k) => {
      k.fillStyle = '#000';
      k.fillRect(0, 0, W, H);
      poolOf(k, W, H, 0.07);
    });
    g.save();
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(this.bg.pool, 0, 0, W, H);
    g.restore();
  }
  /** where the mitten hangs: x, y, size */
  private nail() {
    return this.tall ? [230, 118, 0.42] : this.list.length % 2 ? [this.places[0].x + 145, 148, 0.56] : [480, 150, 0.6];
  }
  private piece(g: G, t: Thing, i: number) {
    const p = this.places[i],
      s = this.size,
      k = this.joy[i],
      lively = this.right[i] && k < 1;
    shadow(g, p.x + 12 * s, p.y + 1, 88 * s, 17 * s, 0.55);
    const hop = this.shy.i === i ? this.shy.k : 0,
      hy = -9 * s * Math.abs(Math.sin(hop * PI * 2)),
      hx = 2.5 * s * Math.sin(hop * PI * 6);
    g.save();
    g.translate(p.x - 100 * s + hx, p.y - 196 * s + hy);
    if (lively) {
      g.scale(s, s);
      t.draw(g, k);
    } else {
      const c = (this.bg['t' + i] ??= bake(260 * s, 260 * s, this.q, (q) => {
        q.scale(s, s);
        q.translate(30, 40);
        t.draw(q, 0);
      }));
      g.drawImage(c, -30 * s, -40 * s, 260 * s, 260 * s);
    }
    /* unloved, and dusty, until somebody says its name */
    if (this.glad[i] < 0.98) {
      const d = (this.bg['d' + i] ??= bake(260 * s, 260 * s, this.q, (q) => {
        const a = this.bg['t' + i];
        if (!a) return;
        q.drawImage(a, 0, 0, 260 * s, 260 * s);
        q.globalCompositeOperation = 'saturation';
        q.fillStyle = 'rgba(128,128,128,.74)';
        q.fillRect(0, 0, 260 * s, 260 * s);
        q.globalCompositeOperation = 'source-over';
        q.fillStyle = 'rgba(122,118,104,.34)';
        q.fillRect(0, 0, 260 * s, 260 * s);
        const r = rng(i + 4);
        for (let n = 0; n < 500; n++) {
          q.fillStyle = `rgba(214,206,186,${r.r(0.05, 0.3)})`;
          q.fillRect(r() * 260 * s, r() * 260 * s, 1.6, 1.6);
        }
        q.globalCompositeOperation = 'destination-in';
        q.drawImage(a, 0, 0, 260 * s, 260 * s);
      }));
      g.setTransform(this.q, 0, 0, this.q, 0, 0);
      g.globalAlpha = 1 - this.glad[i];
      if (!lively) g.drawImage(d, p.x - 130 * s + hx, p.y - 236 * s + hy, 260 * s, 260 * s);
    }
    g.restore();
  }
  /** typed on the machine of the town hall, whose e has jumped since 1961 */
  private typed(i: number) {
    return (this.bg['c' + i] ??= bake(this.cw + 12, this.ch + 12, this.q * 1.15, (g) => {
      const t = this.list[i],
        w = this.cw,
        h = this.ch;
      g.translate(6, 6);
      thing(g, box(0, 0, w, h), '#efe3c2', {
        w: 2.4,
        soft: false,
        seed: i + 2,
        inside: () => {
          fibres(g, 0, 0, w, h, i + 5);
          const s = g.createLinearGradient(0, 0, w, h);
          s.addColorStop(0, 'rgba(255,252,236,.4)');
          s.addColorStop(1, 'rgba(120,76,24,.24)');
          g.fillStyle = s;
          g.fillRect(0, 0, w, h);
        },
      });
      g.strokeStyle = 'rgba(150,54,36,.65)';
      g.lineWidth = 1.4;
      g.strokeRect(5.5, 5.5, w - 11, h - 11);
      const px = 17,
        r = rng(i * 7 + 1),
        type = (s: string, y: number, wt: number) => {
          g.font = `${wt} ${px}px ${CP}`;
          g.textBaseline = 'alphabetic';
          const cw = g.measureText('M').width,
            k = Math.min(1, (w - 16) / (s.length * cw));
          let x = w / 2 - (s.length * cw * k) / 2;
          for (const c of s) {
            g.globalAlpha = r.r(0.78, 1);
            g.fillStyle = '#231d1a';
            g.fillText(c, x + r.r(-0.3, 0.3), y + (c === 'e' ? -1.7 : r.r(-0.35, 0.35)));
            x += cw * k;
          }
          g.globalAlpha = 1;
        };
      type(t.t, 26, 700);
      const ls: string[] = [];
      let l = '';
      for (const q of t.b.split(' ')) {
        if (l && (l + ' ' + q).length > Math.floor((w - 16) / (px * 0.6))) (ls.push(l), (l = q));
        else l = l ? l + ' ' + q : q;
      }
      ls.push(l);
      ls.forEach((s, j) => type(s, 47 + j * 19.5, 400));
    }));
  }
  private paper(g: G, i: number) {
    const c = this.card[i],
      held = this.hold === i,
      w = this.cw + 12,
      h = this.ch + 12;
    g.save();
    if (held) shadow(g, c.x + 14, c.y + this.ch * 0.62, this.cw * 0.62, 26, 0.5);
    else shadow(g, c.x + 6, c.y + this.ch * 0.52, this.cw * 0.56, 10, 0.5);
    g.translate(c.x, c.y + this.ch / 2);
    g.rotate(c.r);
    g.scale(c.s, c.s);
    g.translate(0, -this.ch / 2);
    g.drawImage(this.typed(i), -w / 2, -h / 2, w, h);
    g.restore();
  }
  // ---- the case
  private back(g: G) {
    const { W, H, tall } = this,
      [x, y, w, h] = this.inn;
    g.fillStyle = '#1c1410';
    g.fillRect(0, 0, W, H);
    /* paper, with a pattern that was cheerful once */
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = '#7c8468';
    g.fillRect(x, y, w, h);
    const r = rng(19);
    for (let j = 0; j < 20; j++)
      for (let i = 0; i < 26; i++) {
        const X = x + i * 38 + (j % 2) * 19,
          Y = y + j * 34;
        g.save();
        g.translate(X, Y);
        g.rotate(((i + j) % 3) * 0.6);
        g.fillStyle = 'rgba(232,220,176,.2)';
        for (let k = 0; k < 5; k++) {
          g.rotate(TAU / 5);
          g.beginPath();
          g.ellipse(0, 6, 2.6, 5, 0, 0, TAU);
          g.fill();
        }
        g.fillStyle = 'rgba(150,60,40,.3)';
        g.beginPath();
        g.arc(0, 0, 2.2, 0, TAU);
        g.fill();
        g.restore();
      }
    /* where a frame hung, and damp */
    g.fillStyle = 'rgba(40,52,36,.2)';
    if (!tall) g.fillRect(x + w * 0.72, y + 36, 128, 92);
    for (let i = 0; i < 9; i++) {
      const X = x + r() * w,
        Y = y + r() * h * 0.6,
        R = r.r(40, 130),
        c = g.createRadialGradient(X, Y, R * 0.5, X, Y, R);
      c.addColorStop(0, 'rgba(70,60,30,.1)');
      c.addColorStop(0.55, 'rgba(70,56,24,.12)');
      c.addColorStop(1, 'rgba(70,60,30,0)');
      g.fillStyle = c;
      g.fillRect(X - R, Y - R, R * 2, R * 2);
    }
    const s = g.createLinearGradient(x, y, x, y + h);
    s.addColorStop(0, 'rgba(10,12,8,.5)');
    s.addColorStop(0.3, 'rgba(10,12,8,.05)');
    s.addColorStop(1, 'rgba(10,12,8,.25)');
    g.fillStyle = s;
    g.fillRect(x, y, w, h);
    /* linen on the boards */
    const floors = tall ? (this.list.length > 2 || this.list.length === 2 ? [234, 546] : [234]) : [438];
    for (const f of floors) {
      const d = tall ? 112 : 124,
        t = f - (tall ? 14 : 20);
      const c = g.createLinearGradient(0, t, 0, t + d);
      c.addColorStop(0, '#b8a884');
      c.addColorStop(0.3, '#d8c9a4');
      c.addColorStop(1, '#c4b28a');
      g.fillStyle = c;
      g.fillRect(x, t, w, d);
      g.fillStyle = 'rgba(90,66,30,.16)';
      for (let i = 0; i < w / 5; i++) g.fillRect(x + i * 5, t, 1, d);
      for (let i = 0; i < d / 5; i++) g.fillRect(x, t + i * 5, w, 1);
      ink(
        g,
        [
          [x, t],
          [x + w / 2, t + 1],
          [x + w, t],
        ],
        { w: 2.4, taper: 0, col: 'rgba(40,24,10,.8)' },
      );
      const q = g.createLinearGradient(0, t - 46, 0, t);
      q.addColorStop(0, 'rgba(10,10,6,0)');
      q.addColorStop(1, 'rgba(10,10,6,.34)');
      g.fillStyle = q;
      g.fillRect(x, t - 46, w, 46);
      if (tall) {
        /* the edge of a shelf */
        g.save();
        g.translate(x, t + d - 2);
        g.beginPath();
        g.rect(0, 0, w, 16);
        g.clip();
        wood(g, w, 16, { col: '#7a5230', seed: f });
        g.restore();
        ink(g, box(x, t + d - 2, w, 16), { w: 2.4, soft: false, close: true });
      }
    }
    g.restore();
  }
  private front(g: G) {
    const { W, H, tall } = this,
      [x, y, w, h] = this.inn;
    /* the oak frame */
    g.save();
    g.beginPath();
    g.rect(0, 0, W, H);
    g.rect(x, y, w, h);
    g.clip('evenodd');
    wood(g, W, H, { col: '#8a5f36', dark: 'rgba(44,20,6,.4)', light: 'rgba(255,226,170,.14)', boards: 1, seed: 23 });
    const s = g.createLinearGradient(0, 0, W, H);
    s.addColorStop(0, 'rgba(255,226,160,.3)');
    s.addColorStop(0.5, 'rgba(0,0,0,0)');
    s.addColorStop(1, 'rgba(14,6,0,.5)');
    g.fillStyle = s;
    g.fillRect(0, 0, W, H);
    g.restore();
    ink(g, box(x, y, w, h), { w: 4, soft: false, close: true });
    ink(g, box(x - 7, y - 7, w + 14, h + 14), { w: 1.8, soft: false, close: true, col: 'rgba(31,18,8,.7)' });
    /* the shadow of the frame on what is inside */
    for (const [X, Y, ww, hh, a, b] of [
      [x, y, w, 26, 0, 1],
      [x, y, 22, h, 1, 0],
    ]) {
      const q = g.createLinearGradient(X, Y, X + a * ww, Y + b * hh);
      q.addColorStop(0, 'rgba(6,5,3,.55)');
      q.addColorStop(1, 'rgba(6,5,3,0)');
      g.fillStyle = q;
      g.fillRect(X, Y, ww, hh);
    }
    /* a brass strip */
    const t = this.o.plate ?? 'CASE 3. THE HOME',
      py = y + h + (tall ? 17 : 21),
      pw = tall ? 236 : 300;
    thing(g, box(W / 2 - pw / 2, py - 13, pw, 26), '#c9a24e', {
      w: 2.4,
      soft: false,
      inside: () => brushed(g, W / 2 - pw / 2, py - 14, pw, 28, { col: '#c4a052' }),
    });
    words(g, t, W / 2, py + 6, { px: 17, font: OV, wt: 800, col: '#3a2608', align: 'center' });
    for (const d of [-1, 1]) screw(g, W / 2 + d * (pw / 2 - 10), py, 4, d);
  }
  /** the sign, on two chains */
  private board(g: G) {
    const { W, tall } = this,
      t = this.o.sign ?? 'PLEASE DO NOT TOUCH',
      w = tall ? 292 : 372,
      h = tall ? 34 : 40,
      a = 0.05 * this.swing * Math.sin(this.t * 7);
    this.bg.sign ??= this.bake(w + 20, h + 40, (k) => {
      k.translate(10, 26);
      for (const X of [26, w - 26])
        for (let i = 0; i < 4; i++) {
          k.strokeStyle = i % 2 ? '#c9a24e' : '#8a6c2c';
          k.lineWidth = 2;
          k.beginPath();
          k.ellipse(X, -3 - i * 6, i % 2 ? 1.6 : 3, 4, 0, 0, TAU);
          k.stroke();
        }
      thing(k, box(0, 0, w, h), '#f3ecd8', {
        w: 3,
        soft: false,
        inside: () => {
          k.strokeStyle = '#1f2c4c';
          k.lineWidth = 3;
          k.strokeRect(5, 5, w - 10, h - 10);
          /* chipped enamel */
          k.fillStyle = '#2a2220';
          for (const [X, Y, R] of [
            [w - 16, 8, 5],
            [12, h - 7, 4],
            [w * 0.42, h - 3, 3],
          ]) {
            k.beginPath();
            k.arc(X, Y, R, 0, TAU);
            k.fill();
          }
        },
      });
      words(k, t, w / 2, h / 2 + (tall ? 6.5 : 8), { px: tall ? 19 : 24, font: OV, wt: 800, col: '#1f2c4c', align: 'center' });
    });
    g.save();
    g.translate(W / 2, 0);
    g.rotate(a);
    shadow(g, 6, (tall ? 8 : 12) + h + 4, w * 0.56, 12, 0.45);
    g.drawImage(this.bg.sign, -w / 2 - 10, (tall ? 6 : 9) - 26, w + 20, h + 40);
    g.restore();
  }
  /** a girl in a coat, with two braids, who looks as if she stood inside */
  private pane(g: G) {
    const { tall } = this,
      [x, y, w, h] = this.inn,
      o = this.open;
    if (o >= 1) return;
    this.bg.pane ??= this.bake(w, h, (k) => {
      const c = k.createLinearGradient(0, 0, w, h);
      c.addColorStop(0, 'rgba(214,232,226,.2)');
      c.addColorStop(0.28, 'rgba(214,232,226,.06)');
      c.addColorStop(0.281, 'rgba(230,240,232,.2)');
      c.addColorStop(0.4, 'rgba(230,240,232,.12)');
      c.addColorStop(0.401, 'rgba(214,232,226,.04)');
      c.addColorStop(1, 'rgba(160,190,186,.16)');
      k.fillStyle = c;
      k.fillRect(0, 0, w, h);
      /* the window behind her */
      k.save();
      k.transform(1, -0.08, 0, 1, 0, 0);
      k.fillStyle = 'rgba(255,236,190,.2)';
      const wx = w * (tall ? 0.6 : 0.68),
        wy = h * (tall ? 0.1 : 0.2);
      for (const i of [0, 1]) for (const j of [0, 1, 2]) k.fillRect(wx + i * 62, wy + j * 66, 55, 59);
      k.restore();
      const s = tall ? 1 : 1.16;
      k.translate(w * (tall ? 0.36 : 0.5), h + 8);
      k.scale(s, s);
      this.girl(k);
    });
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x - o * (w + 20), y);
    g.globalAlpha = 0.92 + 0.08 * noise2(this.t, 1);
    g.drawImage(this.bg.pane, 0, 0, w, h);
    g.globalAlpha = 1;
    /* its edge, and the hollow for a finger */
    const e = w - 10;
    g.fillStyle = 'rgba(180,214,206,.55)';
    g.fillRect(e, 0, 7, h);
    g.fillStyle = 'rgba(20,50,46,.7)';
    g.fillRect(e + 7, 0, 3, h);
    const fy = h * (tall ? 0.5 : 0.52);
    g.strokeStyle = 'rgba(240,250,244,.7)';
    g.lineWidth = 2.4;
    g.beginPath();
    g.ellipse(e - 24, fy, 12, 27, 0, 0, TAU);
    g.stroke();
    g.fillStyle = 'rgba(220,240,232,.24)';
    g.fill();
    g.restore();
  }
  /** a girl of twelve in a glass pane: a parting, braids looped up beside the ears, a tweed coat that was new once */
  private girl(k: G) {
    const hair = 'rgba(125,90,54,.62)',
      light = 'rgba(168,128,78,.6)',
      wine = 'rgba(110,42,51,.72)';
    k.fillStyle = 'rgba(196,176,142,.42)';
    k.beginPath();
    k.moveTo(-122, 0);
    k.bezierCurveTo(-120, -96, -92, -120, -34, -138);
    k.lineTo(34, -138);
    k.bezierCurveTo(92, -120, 120, -96, 122, 0);
    k.fill();
    k.save();
    k.clip();
    const r = rng(12);
    for (let i = 0; i < 420; i++) ((k.fillStyle = FLECKS[i % 4]), k.fillRect(r.r(-122, 122), r.r(-138, 0), r.r(1.5, 4), 1.6));
    k.fillStyle = 'rgba(110,42,51,.5)';
    k.fillRect(10, -138, 3.4, 138);
    k.restore();
    /* neck, collar, buttons as big as they were then */
    k.fillStyle = 'rgba(226,192,170,.36)';
    k.fillRect(-14, -164, 28, 34);
    k.fillStyle = wine;
    for (const d of [-1, 1]) {
      k.beginPath();
      k.moveTo(d * 3, -120);
      k.lineTo(d * 20, -148);
      k.lineTo(d * 56, -128);
      k.lineTo(d * 34, -98);
      k.fill();
    }
    for (const y of [-78, -30]) {
      k.fillStyle = 'rgba(91,58,34,.85)';
      k.beginPath();
      k.arc(0, y, 9, 0, TAU);
      k.fill();
      k.strokeStyle = 'rgba(168,120,70,.8)';
      k.lineWidth = 1.6;
      k.beginPath();
      k.arc(0, y, 6, 0, TAU);
      k.stroke();
    }
    /* the back of her hair, then her face */
    k.fillStyle = hair;
    k.beginPath();
    k.ellipse(0, -212, 50, 56, 0, 0, TAU);
    k.fill();
    k.strokeStyle = light;
    k.lineWidth = 2;
    for (const d of [-1, 1])
      for (let i = 0; i < 5; i++) {
        k.beginPath();
        k.moveTo(d * 2, -266 + i * 2);
        k.quadraticCurveTo(d * (20 + i * 5), -262 + i * 5, d * (36 + i * 3), -226 + i * 5);
        k.stroke();
      }
    k.fillStyle = 'rgba(238,206,184,.5)';
    k.beginPath();
    k.moveTo(-37, -218);
    k.bezierCurveTo(-38, -178, -22, -157, 0, -156);
    k.bezierCurveTo(22, -157, 38, -178, 37, -218);
    k.bezierCurveTo(30, -246, 8, -254, 0, -256);
    k.bezierCurveTo(-8, -254, -30, -246, -37, -218);
    k.fill();
    k.fillStyle = 'rgba(24,18,18,.75)';
    for (const d of [-1, 1]) {
      k.beginPath();
      k.ellipse(d * 14, -205, 3.4, 4.8, 0, 0, TAU);
      k.fill();
      k.strokeStyle = 'rgba(84,58,34,.7)';
      k.lineWidth = 2.2;
      k.beginPath();
      k.moveTo(d * 8, -217);
      k.quadraticCurveTo(d * 15, -221, d * 22, -216);
      k.stroke();
    }
    /* she is curious what this is all about */
    k.strokeStyle = 'rgba(120,60,52,.6)';
    k.beginPath();
    k.moveTo(-9, -174);
    k.quadraticCurveTo(1, -169, 11, -176);
    k.stroke();
    /* the braids go down, and up again */
    for (const d of [-1, 1]) {
      const n = 14;
      for (let i = 0; i < n; i++) {
        const f = ((i + 0.5) / n) * TAU,
          X = d * (56 + 17 * Math.sin(f)),
          Y = -206 + 40 * (1 - Math.cos(f)),
          a = Math.atan2(40 * Math.sin(f), d * 17 * Math.cos(f));
        for (const q of [-1, 1]) {
          k.fillStyle = q > 0 ? hair : light;
          k.beginPath();
          k.ellipse(X - q * 3.6 * Math.sin(a), Y + q * 3.6 * Math.cos(a), 9, 5, a + q * 0.55, 0, TAU);
          k.fill();
        }
      }
      k.fillStyle = wine;
      const X = d * 54,
        Y = -207;
      for (const q of [-1, 1]) {
        k.beginPath();
        k.moveTo(X, Y);
        k.lineTo(X + q * 15, Y - 9);
        k.lineTo(X + q * 15, Y + 9);
        k.fill();
      }
      k.beginPath();
      k.arc(X, Y, 4.6, 0, TAU);
      k.fill();
    }
  }
  private sunlight(g: G) {
    const { W, H, tall } = this,
      [mx, my] = this.nail(),
      k = this.sun,
      a = this.right.filter(Boolean).length / this.list.length;
    g.save();
    g.beginPath();
    g.rect(this.inn[0], this.inn[1], this.inn[2], this.inn[3]);
    g.clip();
    g.globalCompositeOperation = 'lighter';
    /* late sun. It has all afternoon to find it */
    const x = lerp(W * (tall ? 0.2 : 0.16), mx, k),
      y = lerp(H * 0.32, my, k),
      R = lerp(tall ? 330 : 470, tall ? 170 : 210, k),
      c = g.createRadialGradient(x, y, 0, x, y, R);
    c.addColorStop(0, `rgba(255,206,120,${0.26 + 0.1 * a + 0.2 * k})`);
    c.addColorStop(1, 'rgba(255,180,90,0)');
    g.fillStyle = c;
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff2d0';
    for (let i = 0; i < 26; i++) {
      const u = (i * 0.137 + this.t * 0.013 * (1 + (i % 3))) % 1;
      g.globalAlpha = 0.5 * Math.sin(u * PI) * (0.4 + 0.6 * noise2(i, this.t * 0.6));
      g.fillRect(x + (noise2(i * 3, this.t * 0.07) - 0.5) * R * 1.5, y + (u - 0.5) * R * 1.3, 2, 2);
    }
    g.restore();
  }
  /** her hand: she is twelve, and it is cold in town halls */
  private fingers(g: G) {
    const h = this.hand;
    if (h.on < 0.02) return;
    const s = this.tall ? 0.74 : 0.86;
    g.save();
    g.globalAlpha = Math.min(1, h.on * 1.2);
    g.translate(h.x + 6, h.y + (1 - h.on) * 80 + (this.hold >= 0 ? 6 : 0));
    g.scale(s, s);
    g.rotate(-0.24);
    shadow(g, 30, 70, 60, 80, 0.3);
    /* sleeve */
    thing(
      g,
      [
        [-4, 104],
        [62, 86],
        [116, 220],
        [236, 520],
        [470, 1000],
        [300, 1080],
        [112, 560],
        [20, 240],
      ],
      TWEED,
      {
        w: 3.2,
        inside: () => {
          this.bg.tweed ??= this.bake(320, 420, (k) => {
            const r = rng(5);
            for (let i = 0; i < 1500; i++) ((k.fillStyle = FLECKS[i % 4]), k.fillRect(r.r(0, 318), r.r(0, 418), r.r(2, 5), 2.2));
          });
          g.drawImage(this.bg.tweed, -10, 80, 320, 420);
          thing(
            g,
            [
              [-12, 106],
              [68, 82],
              [78, 104],
              [2, 130],
            ],
            WINE,
            { w: 2.4 },
          );
          thing(g, ring(30, 146, 9.5, 9.5, 12), '#5b3a22', { w: 2 });
          ink(g, ring(30, 146, 5.6, 5.6, 10), { w: 1.6, col: '#a87846', close: true });
        },
      },
    );
    const sk = (p: Pts, n: number) => thing(g, p, SKIN, { w: 2.8, seed: n });
    const u = h.k;
    /* four fingers that bend when they hold something */
    for (let i = 3; i > 0; i--) {
      const x = 10 + i * 13,
        l = lerp([0, 66, 60, 46][i], 26, u);
      sk(
        [
          [x - 6, 60],
          [x - 7 + i, 60 - l],
          [x + i, 52 - l],
          [x + 7 + i, 60 - l],
          [x + 8, 60],
        ],
        i,
      );
    }
    sk(
      [
        [-2, 58],
        [6, 44],
        [34, 40],
        [58, 48],
        [64, 80],
        [58, 106],
        [2, 116],
        [-4, 90],
      ],
      7,
    );
    /* finger and thumb */
    sk(
      [
        [4, 62],
        [lerp(4, -2, u), 20],
        [lerp(0, -8, u), lerp(-22, -8, u)],
        [lerp(8, -2, u), lerp(-30, -16, u)],
        [lerp(17, 8, u), lerp(-22, -8, u)],
        [20, 20],
        [24, 60],
      ],
      9,
    );
    sk(
      [
        [0, 98],
        [lerp(-22, -14, u), 66],
        [lerp(-34, -14, u), lerp(38, 20, u)],
        [lerp(-26, -6, u), lerp(28, 8, u)],
        [lerp(-14, 6, u), lerp(38, 18, u)],
        [2, 66],
        [18, 84],
      ],
      11,
    );
    g.restore();
  }
  /** closer: a mitten, and what somebody typed about it */
  private close(g: G) {
    const { W, H, tall } = this,
      k = smooth(0, 1, this.near),
      [nx, ny, ns] = this.nail(),
      x = lerp(nx, tall ? 190 : this.o.mitten === 'pair' ? 250 : 330, k),
      y = lerp(ny, tall ? 232 : 280, k),
      s = lerp(ns, tall ? 1.5 : 2, k),
      two = this.second;
    g.fillStyle = `rgba(12,8,4,${0.72 * k})`;
    g.fillRect(0, 0, W, H);
    const c = g.createRadialGradient(x + 60, y, 0, x + 60, y, tall ? 380 : 520);
    c.addColorStop(0, `rgba(255,206,130,${0.5 * k})`);
    c.addColorStop(1, 'rgba(255,190,100,0)');
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = c;
    g.fillRect(0, 0, W, H);
    g.restore();
    g.save();
    g.translate(x, y);
    g.rotate(lerp(0.08, -0.05, k));
    g.scale(s, s);
    shadow(g, 10, 18, 70, 90, 0.55);
    mitten(g);
    g.restore();
    if (two > 0) {
      const e = 1 - Math.pow(1 - two, 3);
      g.save();
      g.translate(x + 82 * s * lerp(1.6, 1, e), y + lerp(H * 0.9, 12, e));
      g.rotate(lerp(0.5, 0.1, e));
      g.scale(s, s);
      shadow(g, 10, 18, 70, 90, 0.55);
      mitten(g, -1);
      g.restore();
    }
    /* the card, large enough to be read by somebody who does not want to */
    const m = this.o.mittenCard ?? {
        t: "MITTEN, CHILD'S",
        b: 'North shore, October 1951. One of a pair. If you have the other, please ask at the desk.',
      },
      w = tall ? 384 : 330,
      h = tall ? 150 : 190;
    this.bg.note ??= this.bake(w + 20, h + 20, (q) => {
      q.translate(10, 10);
      thing(q, box(0, 0, w, h), '#f1e6c8', { w: 2.8, soft: false, inside: () => fibres(q, 0, 0, w, h, 5) });
      q.strokeStyle = 'rgba(150,54,36,.65)';
      q.lineWidth = 1.8;
      q.strokeRect(8, 8, w - 16, h - 16);
      words(q, m.t, w / 2, tall ? 38 : 42, { px: 22, font: CP, wt: 700, col: '#231d1a', align: 'center' });
      words(q, m.b, w / 2, tall ? 66 : 74, { px: 19, font: CP, col: '#231d1a', align: 'center', max: w - 36, lh: 1.24 });
    });
    const cx = tall ? 230 : this.o.mitten === 'pair' ? 718 : 640,
      cy = tall ? 510 : 300,
      a = clamp(k * 1.6 - 0.6);
    g.save();
    g.globalAlpha = a;
    g.translate(cx, cy + (1 - a) * 30);
    g.rotate(0.02);
    shadow(g, 8, h / 2 + 8, w * 0.55, 20, 0.6);
    g.drawImage(this.bg.note, -w / 2 - 10, -h / 2 - 10, w + 20, h + 20);
    g.restore();
    void INK;
  }
}
