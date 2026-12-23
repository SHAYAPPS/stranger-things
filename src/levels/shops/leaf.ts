// Looking at things made of paper: a stack of cards, a page, a photograph, held up in front of you and turned one by one.
// `leaf(s, painters, w, h)` is all a shop needs.
import type { Dir } from '../../story/director';
import { Mini } from '../../story/mini';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { F } from '../../kit/signs';
import { clamp, damp, rng } from '../../core/util';
import { quick, type G, type Pt } from './common-b';
/** is the picture taller than it is wide? (a phone held upright) */
export const upright = () => innerHeight > innerWidth * 1.05;
/** a paragraph, broken where it has to be. Gives back the y under the last line */
export function wrapText(g: G, t: string, x: number, y: number, w: number, lh: number) {
  let line = '';
  for (const p of t.split(' ')) {
    const n = line ? line + ' ' + p : p;
    if (line && g.measureText(n).width > w) {
      g.fillText(line, x, y);
      y += lh;
      line = p;
    } else line = n;
  }
  g.fillText(line, x, y);
  return y + lh;
}
/** one step left or right, from arrows, A and D or the stick */
export class Steps {
  private was = 0;
  /** did the last choice come from the keyboard? */
  keys = false;
  read(m: { dx: number; dy: number }): number {
    const i = E.input,
      k = i.mx > 0.55 ? 1 : i.mx < -0.55 ? -1 : 0,
      d = i.hit.has('right') ? 1 : i.hit.has('left') ? -1 : k !== this.was ? k : 0;
    this.was = k;
    if (d) this.keys = true;
    else if (Math.abs(m.dx) + Math.abs(m.dy) > 1.5) this.keys = false;
    return d;
  }
}
class Leaves extends Mini {
  help: [string, string][] = [];
  cls = 'dimmed';
  cursor = true;
  private i = 0;
  private x = 0;
  private up = 0;
  private go = false;
  private st = new Steps();
  private pics: HTMLCanvasElement[] = [];
  private k: number;
  constructor(
    private L: Pt[],
    private w: number,
    private h: number,
    first = 0,
    private snd = 'paper',
  ) {
    super(upright() ? 440 : 980, upright() ? 660 : 620);
    this.i = first;
    this.k = Math.min((this.W * 0.94) / w, (this.H * 0.86) / h);
    this.help =
      L.length > 1
        ? [
            ['A D', 'Next one'],
            ['alt', 'Put it down'],
          ]
        : [['use', 'Put it down']];
  }
  private pic(i: number) {
    if (!this.pics[i]) {
      const c = document.createElement('canvas'),
        q = this.k * Math.min(2, Math.max(1, devicePixelRatio || 1));
      c.width = Math.round(this.w * q);
      c.height = Math.round(this.h * q);
      const g = c.getContext('2d')!;
      g.scale(q, q);
      this.L[i](g, this.w, this.h);
      this.pics[i] = c;
    }
    return this.pics[i];
  }
  step(dt: number) {
    this.up = damp(this.up, this.go ? 0 : 1, 9, dt);
    this.x = damp(this.x, this.i, 11, dt);
    if (this.bot || (this.go && this.up < 0.05)) return this.win(undefined, 0);
    if (this.go) return;
    let d = this.st.read(this);
    const many = this.L.length > 1,
      inside = Math.abs(this.cx - this.W / 2) < (this.w * this.k) / 2 && Math.abs(this.cy - this.H * 0.47) < (this.h * this.k) / 2;
    if (this.click) {
      if (!many || (!inside && !this.st.keys)) this.go = true;
      else d = this.cx < this.W / 2 && !this.st.keys ? -1 : 1;
    }
    if (E.input.hit.has('alt')) this.go = true;
    if (d && many) {
      const n = clamp(this.i + d, 0, this.L.length - 1);
      if (n === this.i) this.x += d * 0.12;
      else A.sfx(this.snd, { v: 0.5 });
      this.i = n;
    }
    if (this.go) A.sfx(this.snd, { v: 0.4 });
  }
  draw(g: G) {
    const w = this.w * this.k,
      h = this.h * this.k,
      r = rng(4);
    for (let i = Math.min(this.L.length - 1, this.i + 3); i >= 0; i--) {
      const a = i - this.x,
        rot = (r.r(-1, 1) * 0.012 + (((i * 37) % 7) - 3) * 0.004) * (this.L.length > 1 ? 1 : 0.4);
      if (a < -1.02) continue;
      const out = clamp(-a, 0, 1),
        back = clamp(a, 0, 3);
      g.save();
      g.globalAlpha = clamp(this.up * 1.2, 0, 1) * (1 - out * out);
      g.translate(this.W / 2 - out * this.W * 0.42 + back * 5, this.H * 0.47 + (1 - this.up) * 60 - back * 4);
      g.rotate(rot - out * 0.22);
      g.shadowColor = 'rgba(0,0,0,.45)';
      g.shadowBlur = 16;
      g.shadowOffsetY = 6;
      g.drawImage(this.pic(i), -w / 2, -h / 2, w, h);
      g.restore();
    }
    if (this.L.length > 1) {
      g.globalAlpha = this.up;
      g.fillStyle = 'rgba(255,246,224,.8)';
      g.font = `600 15px ${F.ov}`;
      g.textAlign = 'center';
      g.fillText(`${this.i + 1} of ${this.L.length}`, this.W / 2, this.H - 12);
      g.globalAlpha = 1;
    }
  }
}
/** hold up a stack of drawn cards (or one). `w`, `h` is the size the painters work in */
export async function leaf(s: Dir, pics: Pt[], w: number, h: number, o: { first?: number; snd?: string } = {}) {
  if (quick(s)) return s.wait(0.05);
  await s.mini(new Leaves(pics, w, h, o.first, o.snd));
}
