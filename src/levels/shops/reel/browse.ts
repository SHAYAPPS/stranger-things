// Standing in front of a shelf in Second Reel: six films side by side, one in the hand, its front, its back.
import { Mini } from '../../../story/mini';
import { E } from '../../../core/engine';
import { A } from '../../../core/audio';
import { F, fit } from '../../../kit/signs';
import { clamp, damp, PI, rng } from '../../../core/util';
import { snd, type Day, type G } from '../common-b';
import { Steps, upright, wrapText } from '../leaf';
import { BLANK, onShelf, SHELVES, type Film, type ShelfId } from './films';
import { cover, SPINE } from './covers';
import { small, title } from './draw';
/** films that are not there today, and what the card in their place says */
export const OUT: Record<Day, Record<string, string>> = {
  mon: { moose: 'OUT since July. I have called.', umbrella: 'OUT. Fern again.', truck: 'OUT till Thursday.' },
  wed: { moose: 'OUT since July. I have called.', earl: 'OUT till Friday.', fog: 'OUT. I think.', talvi: 'OUT till April.' },
  sat: { countess: 'OUT till Monday.', bridge: 'OUT. A man from the county.', chopper: 'OUT. For training, he says.' },
};
/** stickers that are only on a box on one day */
const EXTRA: Partial<Record<Day, Record<string, string>>> = { sat: { moose: 'HELD FOR TOBY MAKI. No charge. The dog may watch.' } };
const pic = (w: number, h: number, f: (g: G, w: number, h: number) => void) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d')!, w, h);
  return c;
};
/** what is on the other side of the box: 160 x 240 units */
export const back = (f: Film, note?: string) => (g: G, w: number, h: number) => {
  const [bg, fg] = SPINE[f.id],
    r = rng(f.y + f.m);
  if (f.id === 'blank') {
    cover('blank')(g, w, h);
    g.save();
    g.translate(w * 0.5, h * 0.14);
    g.rotate(-0.03);
    /* in pencil, by somebody who did not press very hard */
    g.fillStyle = 'rgba(70,70,84,.72)';
    fit(g, f.b, 0, 0, w * 0.5, h * 0.05, F.mk);
    g.restore();
    return;
  }
  g.save();
  g.scale(w / 160, h / 240);
  g.fillStyle = bg;
  g.fillRect(0, 0, 160, 240);
  const y0 = title(g, [f.t], { y: 5, px: 21, w: 146, c: fg });
  if (f.en) small(g, f.en, 80, y0 + 10, 140, 8, fg, F.ov, 600);
  const y = Math.max(y0 + (f.en ? 18 : 8), 36);
  g.fillStyle = '#f5eedb';
  g.fillRect(8, y, 144, 208 - y);
  /* a still, cut out of the front */
  g.save();
  g.beginPath();
  g.rect(14, y + 6, 66, 47);
  g.clip();
  g.translate(14 - r.r(10, 24), y + 6 - r.r(56, 72));
  g.scale(0.68, 0.68);
  cover(f.id)(g, 160, 240);
  g.restore();
  g.fillStyle = '#3a2f26';
  const facts = [
    String(f.y),
    `${f.m} minutes`,
    f.shelf === 'rain' || f.y < 1948 ? 'Black and white' : f.shelf === 'suomi' && f.id !== 'lautturi' ? 'Finnish only' : 'In color',
  ];
  facts.forEach((t, i) => small(g, t, 87, y + 14 + i * 13, 60, 8.6, '#3a2f26', F.ov, i ? 600 : 800, 'left'));
  g.fillStyle = '#2a211b';
  g.font = `400 9.6px ${F.cp}`;
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  wrapText(g, f.b, 14, y + 66, 134, 11.4);
  /* the shop's own label, and lines that mean something to somebody */
  g.fillStyle = '#e8dcb8';
  g.fillRect(8, 210, 98, 24);
  small(g, 'SECOND REEL', 13, 217, 60, 7.4, '#8c2f24', F.ov, 800, 'left');
  small(g, 'Main Street, Marrow', 13, 226, 70, 6, '#3a2f26', F.ov, 600, 'left');
  small(g, 'No. ' + String(((f.y * 7 + f.m * 3) % 389) + 14).replace('11', '14'), 101, 217, 26, 6.6, '#3a2f26', F.ov, 800, 'right');
  g.fillStyle = '#ffffff';
  g.fillRect(112, 210, 40, 24);
  g.fillStyle = '#111';
  for (let x = 115; x < 149;) {
    const k = r.r(0.5, 1.9);
    g.fillRect(x, 212, k, 17);
    x += k + r.r(0.5, 1.7);
  }
  const n = note ?? f.n;
  if (n) {
    const big = n.length > 34;
    g.save();
    g.translate(97, big ? 186 : 191);
    g.rotate(-0.045);
    g.fillStyle = 'rgba(40,20,10,.25)';
    g.fillRect(-49, -11 + (big ? -5 : 0), 104, big ? 34 : 25);
    g.fillStyle = '#ffd94a';
    g.fillRect(-51, -13 + (big ? -5 : 0), 104, big ? 34 : 25);
    g.fillStyle = '#3a1c14';
    g.font = `400 9.4px ${F.mk}`;
    g.textAlign = 'center';
    wrapText(g, n, 1, -1 + (big ? -6 : 0), 96, 10);
    g.restore();
  }
  g.fillStyle = 'rgba(255,255,255,.07)';
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(110, 0);
  g.lineTo(20, 240);
  g.lineTo(0, 240);
  g.fill();
  g.restore();
};
const edge = (f: Film) => (g: G, w: number, h: number) => {
  const [bg, fg] = SPINE[f.id];
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(w / 2, h * 0.47);
  g.rotate(PI / 2);
  g.fillStyle = fg;
  fit(g, f.t, 0, 1, h * 0.8, w * 0.62, F.cap);
  g.restore();
  if (f.id === 'blank') return;
  g.fillStyle = '#e8dcb8';
  g.fillRect(w * 0.1, h * 0.92, w * 0.8, h * 0.055);
};
/** gives back the ids of the films that were taken down */
export class BoxShelf extends Mini<string[]> {
  help: [string, string][] = [];
  cls = 'dimmed';
  cursor = true;
  private L: Film[];
  private gone: Record<string, string>;
  private port = upright();
  private bw: number;
  private lift: number[];
  private thumbs: HTMLCanvasElement[] = [];
  private sel = 0;
  /** the film in the hand */
  private inHand = -1;
  private k = 0;
  private turn = 0;
  private a = 0;
  private faces: HTMLCanvasElement[] = [];
  private st = new Steps();
  private seen = new Set<string>();
  private leaving = 0;
  private wood: HTMLCanvasElement;
  constructor(
    private shelf: ShelfId,
    private day: Day,
  ) {
    super(upright() ? 440 : 1080, upright() ? 680 : 600);
    /* one of them has no name. It stands with the true ones */
    this.L = shelf === 'true' ? [...onShelf(shelf), BLANK] : onShelf(shelf);
    this.gone = OUT[day];
    const n = this.per();
    this.bw = Math.min(this.port ? 122 : 146, (this.W - 90) / n - 14);
    this.lift = this.L.map(() => 0);
    this.wood = pic(this.W, this.H, (g, w, h) => this.board(g, w, h));
    this.tell();
  }
  private per() {
    return this.port ? Math.ceil(this.L.length / 2) : this.L.length;
  }
  private tell() {
    this.help =
      this.inHand < 0
        ? [
            ['A D', 'Choose'],
            ['use', 'Take it down'],
            ['alt', 'Done'],
          ]
        : [
            ['use', 'Turn it over'],
            ['A D', 'Next one'],
            ['alt', 'Put it back'],
          ];
  }
  private rows() {
    return this.port ? 2 : 1;
  }
  /** where a box stands */
  private spot(i: number) {
    const n = this.per(),
      r = (i / n) | 0,
      left = r === this.rows() - 1 ? this.L.length - n * r : n,
      gap = (this.W - 60 - n * this.bw) / (n + 1);
    return { x: 30 + gap * (1 + (i % n)) + this.bw * ((i % n) + 0.5) + ((n - left) * (this.bw + gap)) / 2, y: this.port ? 316 + r * 252 : 456 };
  }
  private board(g: G, w: number, h: number) {
    const r = rng(this.shelf.length * 7 + 3);
    g.beginPath();
    g.roundRect(6, 6, w - 12, h - 12, 12);
    g.clip();
    const q = g.createRadialGradient(w / 2, h * 0.1, 30, w / 2, h * 0.4, w * 0.62);
    q.addColorStop(0, '#8a6240');
    q.addColorStop(1, '#3a2519');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(30,14,6,${r.r(0.03, 0.14)})`;
      g.fillRect(0, r() * h, w, r.r(1, 3));
    }
    for (let i = 0; i < this.rows(); i++) {
      const y = this.port ? 316 + i * 252 : 456;
      g.fillStyle = 'rgba(0,0,0,.35)';
      g.fillRect(0, y - 34, w, 34);
      g.fillStyle = '#b07a4a';
      g.fillRect(0, y, w, 10);
      g.fillStyle = '#7a4f2e';
      g.fillRect(0, y + 10, w, 26);
      g.fillStyle = 'rgba(0,0,0,.4)';
      g.fillRect(0, y + 36, w, 22);
    }
    /* Tina's sign */
    const sw = Math.min(w * 0.82, 560);
    g.save();
    g.translate(w / 2, this.port ? 62 : 82);
    g.rotate(-0.012);
    g.shadowColor = 'rgba(0,0,0,.5)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 4;
    g.fillStyle = '#f4ead0';
    g.fillRect(-sw / 2, -36, sw, 72);
    g.shadowColor = 'transparent';
    g.fillStyle = 'rgba(236,222,170,.75)';
    g.fillRect(-sw / 2 - 16, -42, 54, 18);
    g.fillRect(sw / 2 - 38, -42, 54, 18);
    g.fillStyle = '#9a2432';
    fit(g, SHELVES[this.shelf], 0, 3, sw * 0.88, 44, F.mk);
    g.restore();
  }
  private thumb(i: number) {
    const f = this.L[i];
    return (this.thumbs[i] ??= pic(Math.round(this.bw * 2), Math.round(this.bw * 3), (g, w, h) => {
      if (this.gone[f.id]) {
        g.fillStyle = '#e8742a';
        g.fillRect(0, h * 0.3, w, h * 0.7);
        g.fillStyle = '#fff6e0';
        fit(g, 'OUT', w / 2, h * 0.45, w * 0.8, h * 0.17, F.ov, 800);
        g.font = `400 ${Math.round(w * 0.105)}px ${F.mk}`;
        g.textAlign = 'center';
        wrapText(g, this.gone[f.id].replace(/^OUT\.? ?/, ''), w / 2, h * 0.63, w * 0.84, w * 0.125);
        g.fillStyle = 'rgba(60,20,0,.75)';
        fit(g, f.t, w / 2, h * 0.94, w * 0.9, h * 0.05, F.ov, 800);
      } else {
        cover(f.id)(g, w, h);
        if (EXTRA[this.day]?.[f.id]) {
          g.save();
          g.translate(w / 2, h * 0.86);
          g.rotate(-0.06);
          g.fillStyle = '#ffd94a';
          g.fillRect(-w * 0.46, -h * 0.07, w * 0.92, h * 0.15);
          g.fillStyle = '#3a1c14';
          fit(g, 'HELD FOR T. MAKI', 0, h * 0.012, w * 0.84, h * 0.08, F.mk);
          g.restore();
        }
      }
    }));
  }
  private take(i: number) {
    const f = this.L[i];
    if (this.gone[f.id]) {
      this.lift[i] = 1.5;
      A.sfx('click', { v: 0.3 });
      return;
    }
    this.inHand = this.sel = i;
    this.k = 0;
    this.turn = this.a = 0;
    this.seen.add(f.id);
    const w = 400,
      h = 600;
    this.faces = [pic(w, h, cover(f.id)), pic(60, h, edge(f)), pic(w, h, back(f, EXTRA[this.day]?.[f.id]))];
    snd('tapeout', undefined, 0.5);
    this.tell();
    this.again();
  }
  /** the keys under the picture depend on what is in the hand */
  private again() {
    const p = this.cv.parentElement?.querySelector('p');
    if (!p) return;
    [...p.querySelectorAll('span')].forEach((q, i) => {
      const t = this.help[i];
      if (t && q.lastChild) q.lastChild.textContent = ' ' + t[1];
    });
  }
  private back() {
    this.inHand = -1;
    snd('tape', undefined, 0.5);
    this.tell();
    this.again();
  }
  /** the next one that is there */
  private next(d: number) {
    for (let i = this.sel + d; i >= 0 && i < this.L.length; i += d) if (this.inHand < 0 || !this.gone[this.L[i].id]) return i;
    return this.sel;
  }
  step(dt: number) {
    if (this.bot)
      return this.win(
        this.L.map((f) => f.id),
        0,
      );
    if (this.leaving) {
      this.leaving += dt;
      if (this.leaving > 0.18) this.win([...this.seen], 0);
      return;
    }
    const d = this.st.read(this),
      up = E.input.hit.has('up') || E.input.hit.has('down'),
      hand = this.inHand >= 0;
    if (hand) {
      this.k = damp(this.k, 1, 9, dt);
      this.a = damp(this.a, this.turn, 7, dt);
      if (d) {
        const n = this.next(d);
        if (n !== this.sel) this.take(n);
      }
      if (this.click) {
        const w = this.big().w;
        if (this.st.keys || Math.abs(this.cx - this.W / 2) < w * 0.56) {
          this.turn += 1;
          A.sfx('paper', { v: 0.4, r: 0.85 });
        } else this.back();
      }
      if (E.input.hit.has('alt')) this.back();
    } else {
      if (d) this.sel = this.next(d);
      if (up && this.port) this.sel = clamp(this.sel + (E.input.hit.has('up') ? -1 : 1) * this.per(), 0, this.L.length - 1);
      let over = -1;
      this.L.forEach((_, i) => {
        const p = this.spot(i);
        if (Math.abs(this.cx - p.x) < this.bw / 2 + 6 && this.cy < p.y + 8 && this.cy > p.y - this.bw * 1.5 - 14) over = i;
      });
      if (!this.st.keys && over >= 0 && over !== this.sel) {
        this.sel = over;
        A.sfx('click', { v: 0.12, r: 1.4 });
      }
      if (this.click) {
        if (this.st.keys) this.take(this.sel);
        else if (over >= 0) this.take(over);
        else if (this.bye()) this.leaving = 0.01;
      }
      if (E.input.hit.has('alt')) this.leaving = 0.01;
    }
    this.lift = this.lift.map((v, i) => damp(v, !hand && i === this.sel ? 1 : 0, 12, dt));
  }
  private bye() {
    return (this.cx > this.W - 130 && this.cy > this.H - 62) || this.cx < 8 || this.cx > this.W - 8 || this.cy < 8 || this.cy > this.H - 8;
  }
  private big() {
    const h = this.port ? 520 : 540;
    return { w: (h * 2) / 3, h };
  }
  draw(g: G) {
    g.globalAlpha = clamp(this.t * 5, 0, 1) * (1 - clamp(this.leaving * 6, 0, 1));
    g.drawImage(this.wood, 0, 0);
    this.L.forEach((f, i) => {
      if (i === this.inHand) return;
      const p = this.spot(i),
        l = this.lift[i],
        w = this.bw * (1 + 0.05 * l),
        h = w * 1.5;
      g.save();
      if (!this.gone[f.id]) {
        g.shadowColor = 'rgba(0,0,0,.5)';
        g.shadowBlur = 9 + 8 * l;
        g.shadowOffsetX = 5;
        g.shadowOffsetY = 3 + 5 * l;
      }
      g.translate(p.x, p.y - 7 * l);
      g.rotate((((i * 5 + this.shelf.length) % 7) - 3) * 0.004 * (1 - l));
      g.drawImage(this.thumb(i), -w / 2, -h, w, h);
      g.restore();
    });
    if (this.inHand < 0) {
      const f = this.L[this.sel],
        y = this.H - (this.port ? 44 : 62);
      const al = this.port ? 'left' : 'center',
        x = this.port ? 24 : this.W / 2,
        mw = this.port ? this.W - 150 : this.W * 0.6;
      g.fillStyle = '#fff1d4';
      fit(g, f.t, x, y, mw, this.port ? 24 : 30, F.cap, 400, al);
      g.fillStyle = 'rgba(255,241,212,.72)';
      fit(
        g,
        f.m ? `${f.en ? f.en + '. ' : ''}${f.y}, ${f.m} minutes` : 'Not one of hers',
        x,
        y + (this.port ? 24 : 28),
        mw,
        this.port ? 13 : 15,
        F.ov,
        600,
        al,
      );
      g.textAlign = 'center';
      g.fillStyle = 'rgba(20,10,6,.55)';
      g.beginPath();
      g.roundRect(this.W - 112, this.H - 52, 92, 34, 8);
      g.fill();
      g.fillStyle = '#fff1d4';
      g.font = `600 15px ${F.ov}`;
      g.textBaseline = 'alphabetic';
      g.fillText('Done', this.W - 66, this.H - 30);
    } else {
      const { w, h } = this.big(),
        p = this.spot(this.inHand),
        k = this.k,
        x = p.x + (this.W / 2 - p.x) * k,
        y = p.y - this.bw * 0.75 + (this.H * 0.49 - (p.y - this.bw * 0.75)) * k,
        q = (this.bw / w) * (1 - k) + k,
        a = this.a * PI + 0.13 * Math.sin(this.t * 0.9) * k + 0.1 * k,
        c = Math.cos(a),
        n = Math.sin(a),
        d = 44,
        [front, spine, rear] = this.faces;
      g.globalAlpha *= 1;
      g.fillStyle = `rgba(12,6,4,${0.55 * k})`;
      g.fillRect(0, 0, this.W, this.H);
      g.save();
      g.translate(x, y);
      g.scale(q, q);
      const fw = w * Math.abs(c),
        sw = d * Math.abs(n),
        tot = fw + sw,
        left = n >= 0 === c >= 0;
      g.shadowColor = 'rgba(0,0,0,.6)';
      g.shadowBlur = 26;
      g.shadowOffsetY = 12;
      g.fillStyle = '#000';
      g.fillRect(-tot / 2 + 2, -h / 2 + 2, tot - 4, h - 4);
      g.shadowColor = 'transparent';
      g.drawImage(c >= 0 ? front : rear, left ? -tot / 2 + sw : -tot / 2, -h / 2, fw, h);
      if (sw > 0.5) {
        const sx = left ? -tot / 2 : tot / 2 - sw;
        g.drawImage(spine, sx, -h / 2, sw, h);
        g.fillStyle = 'rgba(0,0,0,.28)';
        g.fillRect(sx, -h / 2, sw, h);
      }
      g.restore();
    }
    g.globalAlpha = 1;
  }
}
/** everything on one shelf that can be borrowed on that day */
export const there = (shelf: ShelfId, day: Day) => onShelf(shelf).filter((f) => !OUT[day][f.id]);
