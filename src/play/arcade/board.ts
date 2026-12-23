// Everything a machine does around the game: shows off to an empty room, takes a coin, explains itself, counts, asks for three letters.
// Like the games it knows nothing about a browser. `tick` sixty times a second, then `draw`.
import { clamp, pad, type Cart, type Game, type Pad } from './game';
import { BAYER, inks, Screen } from './screen';
export interface Row {
  /** three letters */
  n: string;
  s: number;
  /** month and year, as it stands on the screen */
  d: string;
}
/** what the board asks for and cannot know itself */
export interface House {
  rows: () => Row[];
  /** which place this many points would take, 0 is the top, -1 is none */
  place: (points: number) => number;
  /** and this puts them there */
  sign: (name: string, points: number) => number;
  /** the letters that are there already when somebody signs */
  name: string;
  fx: (n: string, r?: number, v?: number) => void;
  voice: (i: number, f: number, v: number) => void;
  /** something has happened that somebody might like to say something about */
  ev: (n: string, k?: number) => void;
  /** a button, and no money in it: is there another quarter? It comes back as `coin` and then `begin` */
  pay?: () => void;
  /** knows how it goes already: no page to read before the first game */
  known?: boolean;
  /** nothing may shake */
  calm?: boolean;
}
/** what is inside a machine, as far as the cabinet has to know */
export interface Works {
  /** which page it is on, and since how many ticks */
  page: string;
  t: number;
  /** what it shows, after `draw` */
  scr: Screen;
  pal: Uint32Array;
  /** somebody is playing, for real */
  live: boolean;
  /** it has had its quarter, and that was that */
  done: boolean;
  /** how fast and how loud the tune wants to go */
  pace: number;
  music: number;
  /** the best score of this visit; has the last page been seen */
  top: number;
  saw: boolean;
  /** a quarter has fallen in; start */
  coin(): void;
  begin(): void;
  tick(p: Pad): void;
  draw(): Screen;
  /** whoever was here is leaving */
  hurry(): void;
  /** what a pretend player would do now */
  think(k: number): Pad;
}
export type Page = 'title' | 'how' | 'demo' | 'table' | 'read' | 'play' | 'over' | 'sign' | 'after';
/** how long each page stays up while nobody plays, in ticks */
const SHOW: [Page, number][] = [
  ['title', 440],
  ['how', 460],
  ['demo', 1500],
  ['table', 420],
];
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.+-!?~';
export const MAKER = 'KORPELA & DAUGHTER';
export class Board implements Works {
  page: Page = 'title';
  /** ticks on this page */
  t = 0;
  coins = 0;
  game: Game | null = null;
  scr: Screen;
  pal: Uint32Array;
  /** games finished, the best of them, and the last one */
  played = 0;
  top = 0;
  last = 0;
  /** the row that has just been signed */
  mine = -1;
  /** nothing more will happen: somebody had one quarter */
  done = false;
  /** the page at the back has been seen, on this visit */
  saw = false;
  /** the pretend player of the demonstration */
  skill = 0.9;
  private back: Uint8Array;
  private own: Screen;
  private was = pad();
  private name: string[] = [];
  private at = 0;
  private rep = 0;
  private read = false;
  private n: number;
  constructor(
    public cart: Cart,
    public house: House,
    /** one quarter, one life, and that is it */
    public one = false,
    seed = 1,
  ) {
    this.n = seed;
    this.read = !!house.known;
    this.scr = this.own = new Screen(cart.W, cart.H);
    this.pal = inks(cart.ink);
    /* a quiet wall to write on, in the colours of the game */
    const s = new Screen(cart.W, cart.H),
      k = cart.sky;
    for (let y = 0; y < s.H; y++)
      for (let x = 0; x < s.W; x++) {
        const v = (y / s.H) * k.length + BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5;
        s.px[y * s.W + x] = k[clamp(Math.floor(v), 0, k.length - 1)];
      }
    this.back = s.px;
  }
  /** is somebody playing, for real */
  get live() {
    return this.page === 'play' || this.page === 'over' || this.page === 'sign' || this.page === 'read';
  }
  /** how fast and how loud the tune is now */
  get pace() {
    return this.page === 'play' ? this.game!.pace : 1;
  }
  get music() {
    return this.page === 'play' ? this.game!.music : this.page === 'over' || this.page === 'demo' ? 0 : this.page === 'sign' ? 0.5 : 1;
  }
  go(p: Page) {
    this.page = p;
    this.t = 0;
    if (p === 'demo') {
      const g = (this.game = this.cart.make(this.n++ * 31 + 7));
      g.hi = this.house.rows()[0]?.s ?? 0;
    } else if (p === 'title' || p === 'how' || p === 'table') this.game = null;
    this.scr = this.game && (p === 'demo' || p === 'play' || p === 'over') ? this.game.scr : this.own;
  }
  /** clink */
  coin() {
    this.coins++;
    this.house.fx('coin');
    if (!this.live && this.page !== 'title') this.go('title');
  }
  begin() {
    if (this.live || this.coins < 1) return;
    this.coins--;
    this.mine = -1;
    if (!this.read) {
      /* once, for as long as it takes to read. Any button is faster */
      this.read = true;
      this.house.fx('page');
      return this.go('read');
    }
    this.start();
  }
  private start() {
    const h = this.house,
      g = (this.game = this.cart.make(this.n++ * 977 + 3, this.one));
    g.hi = h.rows()[0]?.s ?? 0;
    g.calm = !!h.calm;
    g.fx = h.fx;
    g.voice = h.voice;
    g.ev = h.ev;
    h.fx('start');
    this.go('play');
  }
  /** `p`: the stick and the buttons */
  tick(p: Pad) {
    this.t++;
    const press = (p.a && !this.was.a) || (p.b && !this.was.b),
      t = this.t;
    switch (this.page) {
      case 'title':
      case 'how':
      case 'demo':
      case 'table': {
        if (press && t > 8) {
          if (this.coins > 0) {
            this.begin();
            break;
          }
          this.house.pay?.();
        }
        const i = SHOW.findIndex((x) => x[0] === this.page);
        if (this.page === 'demo') {
          const g = this.game!;
          if (!g.over) g.tick(g.think(this.skill));
          if (g.over && t < SHOW[i][1] - 60) this.t = SHOW[i][1] - 60;
        }
        /* with money in it, it waits */
        if (t >= SHOW[i][1]) this.coins ? this.go('title') : this.go(SHOW[(i + (this.cart.shut && this.page === 'how' ? 2 : 1)) % SHOW.length][0]);
        break;
      }
      case 'read':
        if ((press && t > 14) || t > 540) this.start();
        break;
      case 'play': {
        const g = this.game!;
        g.tick(p);
        if (g.over) {
          this.last = g.score;
          this.top = Math.max(this.top, g.score);
          this.played++;
          this.saw ||= g.saw;
          this.house.fx('over');
          this.house.ev('over', g.score);
          this.go('over');
        }
        break;
      }
      case 'over':
        if (t > 230 || (press && t > 50)) {
          if (this.last > 0 && this.house.place(this.last) >= 0) {
            this.name = [];
            this.at = this.spot(0);
            this.house.fx('place');
            this.house.ev('place', this.house.place(this.last));
            this.go('sign');
          } else this.go('after');
        }
        break;
      case 'sign':
        this.signing(p, press);
        break;
      case 'after':
        if (this.one) this.done ||= t > 200 || (press && t > 40);
        else if (press && t > 20) this.coins > 0 ? this.begin() : this.house.pay?.();
        else if (t > 900) this.go('title');
        break;
    }
    this.was = { ...p };
  }
  private spot(i: number) {
    return Math.max(0, LETTERS.indexOf(this.house.name[i] ?? 'A'));
  }
  private signing(p: Pad, press: boolean) {
    const n = LETTERS.length,
      d = Math.abs(p.x) > 0.45 ? Math.sign(p.x) : Math.abs(p.y) > 0.6 ? Math.sign(p.y) : 0;
    if (this.name.length < 3) {
      if (d) {
        this.rep++;
        if (this.rep === 1 || (this.rep > 18 && this.rep % 5 === 0)) {
          this.at = (this.at + d + n) % n;
          this.house.fx('letter', 0.8 + this.at * 0.02);
        }
      } else this.rep = 0;
      if ((press && this.t > 8) || this.t > 60 * 50) {
        const c = LETTERS[this.at];
        if (c === '~') {
          this.name.pop();
          this.house.fx('erase');
        } else {
          this.name.push(c);
          this.house.fx('pick', 1 + this.name.length * 0.12);
        }
        this.at = this.spot(this.name.length);
        if (this.name.length === 3) this.t = 0;
      }
    } else if (this.t > 34) {
      const w = this.name.join('');
      this.house.name = w;
      this.mine = this.house.sign(w, this.last);
      this.go('after');
    }
  }
  /** sign with whatever is there and be done with it (for somebody who has already left) */
  hurry() {
    if (this.page === 'play') {
      this.last = this.game!.score;
      this.top = Math.max(this.top, this.last);
      this.saw ||= this.game!.saw;
      return;
    }
    if (this.page === 'over' || this.page === 'sign')
      if (this.last > 0 && this.house.place(this.last) >= 0) this.house.sign(this.house.name, this.last);
    this.page = 'after';
  }
  think(k: number): Pad {
    const p = pad(),
      t = this.t;
    if (this.page === 'play') return this.game!.think(k);
    /* everywhere else it reads for a moment and then presses. It signs with the letters that are there */
    p.a = t > (this.page === 'read' ? 150 : 70) && t % 24 < 5;
    return p;
  }
  // ---- the pictures
  draw() {
    const s = this.scr,
      c = this.cart,
      t = this.t,
      [paper, ink, hot, dim] = c.ui,
      m = c.W / 2;
    s.clip();
    s.ox = s.oy = 0;
    const blink = t % 64 < 42,
      ask = this.coins ? 'PRESS THE BUTTON' : 'INSERT COIN';
    switch (this.page) {
      case 'title':
        c.title(s, t);
        s.clip();
        s.ox = s.oy = 0;
        if (t > 100 && blink) s.strip(ask, m, c.H - 34, ink, paper);
        s.rect(0, c.H - 13, c.W, 13, paper);
        s.tiny(MAKER + ' ' + (c.year ?? 1982), m, c.H - 9, dim, { mid: true });
        break;
      case 'how':
      case 'read':
        c.how(s, t);
        s.clip();
        if (this.page === 'read' ? t > 60 && blink : blink) s.strip(this.page === 'read' ? 'PRESS WHEN READY' : ask, m, c.H - 15, hot, paper);
        break;
      case 'demo':
        this.game!.draw();
        s.clip();
        s.ox = s.oy = 0;
        if (blink) s.strip(ask, m, c.H - 44, ink, paper);
        break;
      case 'play':
        this.game!.draw();
        if (t < 40 && t & 4) (s.clip(), (s.ox = s.oy = 0), s.strip('GO', m, c.H / 2, ink, paper));
        break;
      case 'over': {
        this.game!.draw();
        s.clip();
        s.ox = s.oy = 0;
        s.mist(0, 0, c.W, c.H, paper, clamp(t / 40) * 0.7);
        if (t < 16) break;
        const y = Math.round(c.H * 0.3),
          g = this.game!;
        s.rect(0, y - 14, c.W, 84, paper);
        s.rect(0, y - 14, c.W, 1, dim);
        s.rect(0, y + 69, c.W, 1, dim);
        s.text('GAME OVER', m, y - 2, ink, { mid: true, k: c.W < 250 ? 2 : 3 });
        if (g.end) s.text(g.end, m, y + 27, hot, { mid: true });
        s.text(String(g.score), m, y + 45, ink, { mid: true, k: 2 });
        break;
      }
      case 'sign':
        this.asking(s);
        break;
      default:
        this.table(s);
        if (this.page === 'after') {
          if (this.one) s.text('THAT WAS THE QUARTER', m, c.H - 17, dim, { mid: true });
          else if (blink) s.text(this.coins || this.house.pay ? 'PRESS TO GO AGAIN' : 'INSERT COIN', m, c.H - 17, hot, { mid: true });
        } else if (blink) s.text(ask, m, c.H - 17, hot, { mid: true });
    }
    return s;
  }
  private table(s: Screen) {
    const c = this.cart,
      t = this.t,
      [, ink, hot, dim] = c.ui,
      m = c.W / 2,
      rows = this.house.rows().slice(0, 9),
      tall = c.H > 250,
      y0 = tall ? 70 : 50,
      /* eight lines, and once a ninth */
      n = Math.max(8, rows.length),
      dy = (tall ? 21 : 17) - (n - 8) * 2;
    s.px.set(this.back);
    s.text(c.best, m, tall ? 26 : 16, ink, { mid: true, k: c.best.length * 16 > c.W - 10 ? 1 : 2, sh: c.ui[0] });
    s.rect(m - 60, tall ? 48 : 36, 120, 1, dim);
    rows.forEach((r, i) => {
      if (t < 12 + i * 7 + (i > 7 ? 45 : 0)) return;
      const y = y0 + i * dy,
        me = i === this.mine && this.page === 'after',
        k = me ? (t & 8 ? hot : ink) : i ? ink : hot,
        x = c.W < 250 ? 0 : 30;
      s.text(i + 1, x + 14, y, dim);
      s.text(r.n, x + 38, y, k);
      s.text(r.s, x + 142, y, k, { end: true });
      s.tiny(me ? 'NOW' : r.d, x + 206, y + 1, dim, { end: true });
      s.rect(x + 14, y + 11, 192, 1, c.sky[0] === 1 ? 2 : c.ui[0]);
    });
    if (this.page === 'after' && this.mine < 0 && this.played) s.text('YOU: ' + this.last, m, y0 + n * dy + 2, dim, { mid: true });
  }
  private asking(s: Screen) {
    const c = this.cart,
      [paper, ink, hot, dim] = c.ui,
      m = c.W / 2,
      y = Math.round(c.H * 0.36),
      full = this.name.length === 3,
      at = this.house.place(this.last);
    s.px.set(this.back);
    s.text(at === 0 ? 'NOBODY IS BETTER' : 'NUMBER ' + (at + 1), m, y - 66, hot, { mid: true });
    s.text(String(this.last), m, y - 48, ink, { mid: true, k: 2 });
    s.text('WHO WAS THAT?', m, y - 20, dim, { mid: true });
    for (let i = 0; i < 3; i++) {
      const x = m - 62 + i * 44,
        now = i === this.name.length,
        ch = this.name[i] ?? (now ? LETTERS[this.at] : '');
      s.rect(x - 2, y, 38, 40, paper);
      s.rect(x - 2, y + 40, 38, 2, now && this.t & 16 ? ink : dim);
      if (ch && ch !== '~' && (!full || this.t & 4)) s.text(ch, x + 3, y + 6, now ? hot : ink, { k: 4 });
    }
    if (full) return;
    /* all the letters on a wheel, the one you mean in front */
    const n = LETTERS.length,
      yy = y + 66;
    for (let i = -5; i <= 5; i++) {
      const ch = LETTERS[(this.at + i + n * 2) % n],
        a = i * 0.22,
        x = m + Math.sin(a) * (c.W * 0.48),
        v = yy + (1 - Math.cos(a)) * 34;
      if (ch === '~') s.tiny('BACK', x, v + 2, i ? dim : hot, { mid: true });
      else s.text(ch, x, v - (i ? 0 : 4), i ? (Math.abs(i) < 3 ? ink : dim) : hot, { mid: true, k: i ? 1 : 2 });
    }
    s.tiny('STICK: CHOOSE   BUTTON: TAKE IT', m, c.H - 14, dim, { mid: true });
  }
}
