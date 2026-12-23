// Eight keys with tape on them. Linnea stuck the numbers there for a girl of six who did not want to learn notes, and wrote the tune under them:
// a waltz that a man in room 9 hummed every night and always fell asleep over. Nobody has lifted the lid since, and nobody has tuned it.
//   const r = await playPiano(s);   // r.tune: she got to the end · r.middle: also through the part that Wren wrote in
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { canvas, clamp, damp, PI, rng } from '../../core/util';
import { ground, hand, stroke } from '../../kit/paper';
import type { Piano } from '../../kit/home';
import { F } from '../../kit/signs';
import { Mini } from '../../story/mini';
import type { Dir } from '../../story/director';
import { MIDDLE, TUNE } from './papers';
import type { Day } from './plan';
type G = CanvasRenderingContext2D;
/** two years without a tuner: how far each of the eight has slipped, in half steps. Number six was always the worst */
const OFF = [-0.08, 0.06, -0.03, 0.02, -0.1, -0.18, 0.05, 0.07];
/** what a left hand would do under it, a chord for each bar */
const LEFT = [
    [45, 60, 64],
    [45, 60, 64],
    [38, 62, 65],
    [40, 59, 62],
    [45, 60, 64],
    [41, 60, 65],
    [40, 56, 62],
    [45, 60, 64],
  ],
  LEFT2 = [
    [48, 64, 67],
    [43, 64, 67],
    [43, 59, 65],
    [38, 59, 65],
    [41, 60, 65],
    [48, 60, 64],
    [40, 59, 62],
    [40, 56, 62],
  ];
export interface Played {
  /** how many keys were struck */
  notes: number;
  tune: boolean;
  middle: boolean;
}
const W = 820,
  H1 = 214,
  /* a row of the song: beats from x0, dx apart */ X0 = 30,
  DX = 31.6;
export class Keys extends Mini<Played> {
  private lit = Array(8).fill(0) as number[];
  private row = 0;
  private at = 0;
  private miss = 0;
  private sel = 1;
  private got: Played = { notes: 0, tune: false, middle: false };
  private strip: HTMLCanvasElement;
  private rows: number[][];
  private ring = [X0, 0];
  private step_ = 0;
  private back = 0;
  private flash = 0;
  private last: () => void;
  constructor(
    private p: Piano,
    private o: { middle?: boolean; /** somebody plays the left hand */ left?: boolean; on?: (what: 'tune' | 'middle' | 'first') => void } = {},
  ) {
    super(W, H1 + (o.middle ? 44 : 0));
    this.cls = 'low';
    this.cursor = true;
    this.rows = o.middle ? [TUNE, MIDDLE] : [TUNE];
    this.help =
      E.input.dev === 'touch'
        ? [['Tap', 'Play']]
        : E.input.dev === 'pad'
          ? [
              ['use', 'Play'],
              ['crouch', 'Close the lid'],
            ]
          : [
              ['1', 'to'],
              ['8', 'Play'],
              ['crouch', 'Close the lid'],
            ];
    this.strip = this.paper();
    const f = (e: KeyboardEvent) => {
      const m = /^(?:Digit|Numpad)([1-8])$/.exec(e.code);
      if (m && !e.repeat) this.hit(+m[1] - 1);
    };
    addEventListener('keydown', f);
    this.last = () => removeEventListener('keydown', f);
  }
  override stop() {
    this.last();
    for (let i = 0; i < 8; i++) this.p.press(i, false);
    super.stop();
  }
  /** her pencil, and under it, since Thursday, somebody else's ink */
  private paper() {
    const h = this.o.middle ? 112 : 66,
      [c, g] = canvas(W * 1.5, h * 1.5);
    g.scale(1.5, 1.5);
    ground(g, W - 4, h, '#efe4c6', { seed: 41, folds: 1 });
    this.rows.forEach((t, r) => {
      const y = 40 + r * 44;
      t.forEach((k, i) => {
        const x = X0 + i * DX;
        if (i && i % 3 === 0)
          stroke(
            g,
            [
              [x - DX / 2, y - 22],
              [x - DX / 2 + 1, y + 8],
            ],
            1.1,
            r ? '#34406a' : '#6a655c',
            { seed: i + r * 40, alpha: 0.6 },
          );
        if (k) hand(g, String(k), x, y, 24, { k: 'pen', align: 'center', col: r ? '#34406a' : '#4c4842' });
        else hand(g, '-', x, y - 2, 18, { k: 'pen', align: 'center', col: r ? '#7a82a0' : '#a09a8c' });
      });
    });
    return c;
  }
  private get song() {
    return this.rows[this.row];
  }
  private next(k: number) {
    const s = this.song;
    while (k < s.length && !s[k]) k++;
    return k;
  }
  private hit(i: number) {
    if (this.ended || E.paused) return;
    this.sel = i;
    this.lit[i] = 1;
    this.p.press(i, true);
    this.got.notes++;
    if (this.got.notes === 1) this.o.on?.('first');
    strike(this.p, this.p.midi[i] + OFF[i], 0.34);
    const want = this.song[this.at] - 1;
    if (want === i) {
      this.miss = 0;
      this.step_ = 1;
      if (this.o.left && this.at % 3 === 0) {
        const c = (this.row ? LEFT2 : LEFT)[this.at / 3];
        strike(this.p, c[0], 0.2);
        for (const d of [0.38, 0.76]) for (const m of c.slice(1)) strike(this.p, m, 0.1, d);
      }
      this.at = this.next(this.at + 1);
      if (this.at >= this.song.length) this.done();
    } else if (++this.miss >= 2) {
      /* not a test: go back to the beginning of the line and nobody has heard anything */
      this.miss = 0;
      this.at = this.at >= 12 ? this.next(12) : 0;
    }
  }
  private done() {
    const what = this.row ? 'middle' : 'tune';
    this.got[what] = true;
    this.flash = 1;
    this.at = 0;
    this.row = (this.row + 1) % this.rows.length;
    this.o.on?.(what);
  }
  step(dt: number) {
    const i = E.input;
    for (let k = 0; k < 8; k++) {
      const was = this.lit[k];
      this.lit[k] = Math.max(0, was - dt * 3.4);
      if (was > 0 && !this.lit[k]) this.p.press(k, false);
    }
    this.flash = Math.max(0, this.flash - dt * 0.5);
    this.step_ = Math.max(0, this.step_ - dt * 4);
    const h = this.o.middle ? 112 : 66;
    this.ring[0] = damp(this.ring[0], X0 + this.at * DX, 16, dt);
    this.ring[1] = damp(this.ring[1], this.row, 12, dt);
    if (this.bot && !this.ended) {
      for (const t of this.rows) for (const k of t) if (k) this.got.notes++;
      this.got.tune = true;
      this.got.middle = !!this.o.middle;
      this.win(this.got, 0);
      return;
    }
    if (i.hit.has('left')) this.sel = (this.sel + 7) % 8;
    if (i.hit.has('right')) this.sel = (this.sel + 1) % 8;
    if (i.hit.has('use') && !i.locked && !this.click) this.hit(this.sel);
    if (this.click) {
      const k = this.over(h);
      if (k >= 0) this.hit(k);
      else if (this.cx > W - 128 && this.cy > h + 20) this.leave();
    }
    /* walking away counts as closing the lid */
    this.back = i.my < -0.6 ? this.back + dt : 0;
    if (i.hit.has('crouch') || i.hit.has('alt') || this.back > 0.35) this.leave();
  }
  private leave() {
    this.win(this.got, 0.05);
  }
  private box(k: number, h: number): [number, number, number, number] {
    return [14 + k * 83, h + 12, 80, this.H - h - 16 - (k === 1 ? 34 : 0)];
  }
  private over(h: number) {
    for (let k = 0; k < 8; k++) {
      const [x, y, w, q] = this.box(k, h);
      if (this.cx >= x && this.cx < x + w && this.cy >= y - 6 && this.cy < y + q + (k === 1 ? 34 : 0)) return k;
    }
    return -1;
  }
  draw(g: G) {
    const h = this.o.middle ? 112 : 66;
    g.save();
    g.shadowColor = 'rgba(0,0,0,.4)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 3;
    g.drawImage(this.strip, 0, 0, W, h);
    g.restore();
    if (this.flash > 0) {
      g.fillStyle = `rgba(255,214,120,${0.35 * Math.min(1, this.flash * 2)})`;
      g.fillRect(0, (1 - this.row) * 44 * (this.rows.length - 1), W - 4, 60);
    }
    /* a pencil ring round the number that comes next */
    const r = rng(this.at + this.row * 50 + 3),
      x = this.ring[0],
      y = 31 + this.ring[1] * 44;
    g.strokeStyle = '#c8502f';
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    g.beginPath();
    for (let i = 0; i <= 26; i++) {
      const a = (i / 23) * PI * 2 + r.r(0, 0.02),
        q = 1 + 0.06 * Math.sin(a * 2 + this.at) - this.step_ * 0.12;
      g.lineTo(x + Math.cos(a) * 15.5 * q, y + Math.sin(a) * 17 * q);
    }
    g.stroke();
    const over = E.input.dev === 'touch' ? -1 : this.over(h);
    for (let k = 0; k < 8; k++) this.key(g, k, h, k === over || (E.input.dev === 'pad' && k === this.sel));
    /* the way out */
    const bx = W - 132,
      by = h + 12,
      bh = this.H - h - 16,
      hot = this.cx > bx && this.cy > by && !E.input.locked;
    g.fillStyle = hot ? '#8a4c2c' : '#6e3a20';
    g.beginPath();
    g.roundRect(bx, by, 128, bh, 7);
    g.fill();
    g.strokeStyle = 'rgba(255,220,170,.25)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.roundRect(bx + 5, by + 5, 118, bh - 10, 5);
    g.stroke();
    g.fillStyle = '#e8c88a';
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.font = `600 17px ${F.ov}`;
    g.fillText('Close', bx + 64, by + bh / 2 - 3);
    g.fillText('the lid', bx + 64, by + bh / 2 + 18);
  }
  private key(g: G, k: number, h: number, hot: boolean) {
    const [x, y, w, q] = this.box(k, h),
      d = clamp(this.lit[k] * 1.6) * 5,
      dark = k === 1;
    g.fillStyle = 'rgba(0,0,0,.5)';
    g.beginPath();
    g.roundRect(x - 1.5, y - 2, w + 3, q + 6, [0, 0, 7, 7]);
    g.fill();
    const f = g.createLinearGradient(0, y, 0, y + q);
    if (dark) {
      f.addColorStop(0, '#2c2824');
      f.addColorStop(0.86, hot ? '#3e3832' : '#1d1a17');
      f.addColorStop(1, '#4a443c');
    } else {
      f.addColorStop(0, '#cfc6b0');
      f.addColorStop(0.12, hot ? '#fffaf0' : '#f2ead8');
      f.addColorStop(1, hot ? '#fff6e2' : '#e4dac2');
    }
    g.fillStyle = f;
    g.beginPath();
    g.roundRect(x, y - 3 + d * 0.4, w, q + d * 0.6, [0, 0, 6, 6]);
    g.fill();
    if (this.lit[k] > 0) {
      g.fillStyle = `rgba(255,190,96,${0.4 * this.lit[k]})`;
      g.fill();
    }
    /* the tape, and her number on it */
    const ty = y + q - 48 + d;
    g.save();
    g.translate(x + w / 2, ty + 15);
    g.rotate(0.05 * Math.sin(k * 5.3));
    g.fillStyle = dark ? '#d8cca4' : '#e6d6a4';
    g.fillRect(-25, -15, 50, 30);
    g.fillStyle = 'rgba(120,90,40,.16)';
    g.fillRect(-25, -15, 50, 3);
    g.fillStyle = '#3a4458';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `700 25px ${F.mk}`;
    g.fillText(String(k + 1), 0, 1.5);
    g.restore();
  }
}
/** one hammer, at the piano itself. `after` in seconds */
export function strike(p: Piano, midi: number, v: number, after = 0) {
  if (!A.c || A.c.state !== 'running') return;
  const g = A.node({ v: 1, p: p.p, rev: 0.32, ref: 3.4 } as any),
    t = A.c.currentTime + 0.004 + after,
    f = 440 * 2 ** ((midi - 69) / 12),
    d = midi < 56 ? 2.2 : 3.2;
  /* old felt on two strings that no longer quite agree, and the key landing on its rail */
  for (const [k, a, e] of [
    [1, 1, 1],
    [1.0021, 0.4, 0.9],
    [2, 0.42, 0.7],
    [3, 0.16, 0.45],
    [4, 0.09, 0.3],
    [5.02, 0.04, 0.2],
  ])
    A.osc(g, t, f * k * (1 + 0.0003 * Math.floor(k) ** 2), d * e, v * a * 0.34, { a: 0.012 });
  A.nz(g, t, 0.05, v * 0.12, { k: 'pink', ty: 'lowpass', f: 700 });
}
/** lift the lid, play, and close it again. Any scene and anybody may call it; it only needs the piano of this house */
export async function playPiano(
  s: Dir,
  o: { on?: (what: 'tune' | 'middle' | 'first') => void; /** somebody stands beside the stool and plays the left hand */ left?: boolean } = {},
): Promise<Played> {
  const w = s.w,
    p = w.obj.piano as Piano,
    d = w.obj.day as Day,
    a = E.player.a;
  let r: Played = { notes: 0, tune: false, middle: false };
  await s.cut(
    async () => {
      if (a) {
        a.put(3.42, 0, 1.62, PI);
        a.do('reach');
      }
      p.lid(1);
      A.sfx('lid', { p: p.p, v: 0.6 });
      s.shot({ from: [3.72, 1.5, 1.66], to: [3.6, 1.42, 1.5], look: [3.47, 0.56, 0.72], fov: 44, dur: 2.2, hand: 0.2 });
      if (a) a.root.visible = false;
      await s.wait(0.55);
      r = await s.mini(new Keys(p, { middle: d.whole, left: o.left, on: o.on }));
      p.lid(0);
      A.sfx('lid', { p: p.p, v: 0.8, r: 0.8 });
      if (a) a.root.visible = true;
      await s.wait(0.35);
    },
    { skip: false, bars: false },
  );
  return r;
}
