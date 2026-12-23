// How much picture this machine can carry. One ladder of eight steps: going down it, features go first and sharpness goes last.
// `auto`, the usual setting, begins with a guess from the name of the graphics chip. Whenever the black is closed it takes the time of a few real pictures,
// moves up or down until they fit, and remembers what was right, for the machine and for every level. While somebody is looking the step never changes: a machine
// that struggles draws its shadows less often, then leaves out the dark corners, then draws fewer dots, all so slowly that nobody sees it happen, and
// takes the lower step when the black is closed again.
import { settings, store } from './engine';
import { isTouch } from './util';
export interface Step {
  /** dots of the picture for one point of the window, at most */
  px: number;
  /** millions of dots, at most: a wall of a screen must not cost more than the chip can do */
  dots: number;
  /** how often every edge is looked at to make it smooth: 4, 2, or 0 for a cheap filter instead */
  msaa: number;
  /** corners are darker */
  ao: boolean;
  /** what is out of focus: how many looks round every dot */
  lens: number;
  /** lamps that a shader knows of, and how many of them are used. Another number of lamps means new shaders for everything */
  pts: number;
  use: number;
  /** the sun's shadow: dots along one side of its picture, and in every how many pictures it is drawn again */
  sh: number;
  every: number;
  /** plants, leaves, moths: times the usual */
  dens: number;
  /** people: how finely they are made, and how many without a name there are at most */
  body: number;
  crowd: number;
  /** metres to where small things end: gutters, handles, flower pots */
  fine: number;
  /** the sun reaches through trees and mist */
  rays: boolean;
  /** puddles and the lake show what stands over them */
  wet: boolean;
  /** dots along one side of a painted surface */
  tex: number;
}
/** from a phone that is getting on, to a desk with a big graphics card */
export const LADDER: Step[] = [
  { px: 1.2, dots: 0.8, msaa: 0, ao: false, lens: 12, pts: 4, use: 3, sh: 1024, every: 3, dens: 0.3, body: 0.45, crowd: 8, fine: 18, rays: false, wet: false, tex: 512 }, // prettier-ignore
  { px: 1.5, dots: 1.3, msaa: 0, ao: false, lens: 12, pts: 4, use: 4, sh: 1024, every: 3, dens: 0.4, body: 0.45, crowd: 12, fine: 24, rays: false, wet: false, tex: 512 }, // prettier-ignore
  { px: 1.2, dots: 1.6, msaa: 0, ao: false, lens: 12, pts: 6, use: 5, sh: 1024, every: 2, dens: 0.6, body: 0.75, crowd: 18, fine: 32, rays: false, wet: false, tex: 1024 }, // prettier-ignore
  { px: 1.2, dots: 2.1, msaa: 0, ao: true, lens: 16, pts: 6, use: 5, sh: 2048, every: 2, dens: 0.75, body: 0.75, crowd: 26, fine: 38, rays: true, wet: false, tex: 1024 }, // prettier-ignore
  { px: 1.2, dots: 2.1, msaa: 2, ao: true, lens: 16, pts: 6, use: 6, sh: 2048, every: 2, dens: 0.9, body: 1, crowd: 40, fine: 45, rays: true, wet: false, tex: 1024 }, // prettier-ignore
  { px: 1.25, dots: 2.6, msaa: 4, ao: true, lens: 40, pts: 6, use: 6, sh: 2048, every: 2, dens: 1, body: 1, crowd: 40, fine: 45, rays: true, wet: true, tex: 1024 }, // prettier-ignore
  { px: 1.6, dots: 3.8, msaa: 4, ao: true, lens: 40, pts: 6, use: 6, sh: 2048, every: 2, dens: 1, body: 1, crowd: 40, fine: 50, rays: true, wet: true, tex: 1024 }, // prettier-ignore
  { px: 2, dots: 8.3, msaa: 4, ao: true, lens: 40, pts: 8, use: 8, sh: 4096, every: 1, dens: 1.25, body: 1.25, crowd: 40, fine: 60, rays: true, wet: true, tex: 1024 }, // prettier-ignore
];
/** what stands in the settings, and which step it means */
export const NAMED: Record<string, number> = { low: 2, medium: 4, high: 7, ultra: 8 };
/** no graphics chip at all: the processor has to paint every dot */
const SOFT = /swiftshader|llvmpipe|softpipe|basic render|software/i,
  /** as far as `auto` goes by itself */ TOP = 7;
/** a first idea from the name of the chip. It only has to be near enough: the first black puts it right */
export function guess(chip: string, touch: boolean, cores = 0, gb = 0): number {
  const n = chip.toLowerCase(),
    no = +(/(?:adreno|mali-g|rtx|gtx|rx|mx)\D{0,8}(\d+)/.exec(n)?.[1] || 0);
  let s = touch ? 2 : 4;
  if (SOFT.test(n)) return 1;
  if (/adreno/.test(n)) s = no >= 730 ? 3 : no && no < 615 ? 1 : 2;
  else if (/mali/.test(n)) s = no >= 700 || (no >= 77 && no < 100) ? 3 : no ? 2 : 1;
  else if (/powervr|videocore/.test(n)) s = 1;
  else if (/apple/.test(n)) s = touch ? 3 : /m\d+ (pro|max|ultra)/.test(n) ? 7 : /m\d/.test(n) ? 6 : 5;
  else if (/geforce mx|geforce gt \d|\d{3}m\b|gtx (6|7|8|9[0-5])\d\d?\b/.test(n) && !/radeon/.test(n)) s = 4;
  else if (/rtx|radeon rx|gtx|radeon pro w|arc.{0,6} [ab]\d/.test(n)) s = 7;
  else if (/geforce|quadro|radeon pro/.test(n)) s = 6;
  else if (/iris.{0,6}xe|arc/.test(n)) s = 5;
  else if (/intel|radeon/.test(n)) s = 3;
  if ((cores && cores <= 2) || (gb && gb <= 2)) s = Math.min(s, 2);
  return s;
}
const med = (a: number[]) => a.slice().sort((x, y) => x - y)[a.length >> 1];
export class Quality {
  /** where we stand on the ladder, 1 to 8 */
  step = 7;
  /** nobody has chosen, so we may */
  auto = false;
  /** what the browser says the chip is called */
  chip = '';
  /** the browser draws without the graphics chip. The title says so, and how to switch it on (src/ui/stats.ts) */
  soft = false;
  /** how much has been given up while somebody is looking: 1 shadows less often, 2 no dark corners, 3 and 4 fewer dots */
  relief = 0;
  /** our own code is what is slow, not the chip: people further away move less often */
  busy = false;
  /** milliseconds from one picture to the next, as it should be */
  goal = 1000 / 60;
  /** milliseconds the last pictures behind the black really took, the chip's work included */
  cost = 0;
  /** the last two seconds: milliseconds a picture took from start to start, how many of them were spent in our own code, the slowest one in twenty */
  now = { mean: 0, own: 0, slow: 0 };
  private touch = false;
  private at: Record<string, number> = {};
  /** steps that were too much for the level we are in */
  private no = 9;
  private level = '';
  private down = false;
  private worst = 0;
  /** a period of play */
  private all: number[] = [];
  private own = 0;
  private since = 0;
  private bad = 0;
  private good = 0;
  /** how often each kind of relief was not enough in this level. Twice, and it is not tried again */
  private fails = [0, 0, 0, 0, 0];
  private last = 0;
  private wish = 60;
  private fixed = false;
  get q(): Step {
    return LADDER[this.step - 1];
  }
  /** `asked`: what stands behind ?q= in the address, for tests */
  start(gl: WebGL2RenderingContext, asked: string | null) {
    const n: any = navigator;
    this.touch = isTouch();
    try {
      const x = gl.getExtension('WEBGL_debug_renderer_info');
      this.chip = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
    } catch {
      /* then without a name */
    }
    this.soft = SOFT.test(this.chip);
    const was = store.get('quality', { chip: '', step: 0, at: {} as Record<string, number> });
    if (was.chip === this.chip && was.step) this.at = was.at;
    this.auto = !asked && !NAMED[settings.quality];
    this.step =
      NAMED[asked || settings.quality] || (was.chip === this.chip && was.step) || guess(this.chip, this.touch, n.hardwareConcurrency, n.deviceMemory);
    this.fixed = !!asked;
  }
  private fresh() {
    this.relief = this.worst = this.bad = this.good = this.own = this.since = 0;
    this.busy = this.down = false;
    this.no = 9;
    this.all = [];
    this.fails.fill(0);
  }
  /** the player has chosen something else in the settings. True: the picture has to be made anew */
  choose() {
    if (this.fixed) return false;
    const was = this.step,
      n = NAMED[settings.quality];
    this.auto = !n;
    this.step = n || this.at[this.level] || store.get('quality', { step: 0 }).step || guess(this.chip, this.touch);
    this.fresh();
    return this.step !== was;
  }
  /** a level opens: true when it wants another step than the last one */
  open(name: string) {
    const was = this.step;
    if (this.auto && this.level) this.keep(this.worst > 1 ? Math.max(1, was - 1) : was);
    this.level = name.split(':')[0];
    this.fresh();
    if (this.auto && this.at[this.level]) this.step = this.at[this.level];
    return this.step !== was;
  }
  private keep(step: number) {
    this.at[this.level] = step;
    store.set('quality', { chip: this.chip, step: Math.round(med(Object.values(this.at))), at: this.at });
  }
  /** the black is closed and wants to open again: what had to be given up in the light is given up for good now. True: another step */
  rest(): boolean {
    if (!this.auto || this.relief < 2 || this.step < 2) return false;
    this.no = Math.min(this.no, this.step--);
    this.down = true;
    this.relief = this.worst = 0;
    this.fails.fill(0);
    return true;
  }
  /** behind the black: how long the last pictures really took, with nothing left to do for the chip. True: another step, please time it again */
  judge(took: number[]): boolean {
    const ms = (this.cost = med(took));
    if (!this.auto) return false;
    /* the scene's own code needs a little as well */
    const may = this.goal * 0.78,
      top = this.touch ? 5 : TOP,
      was = this.step;
    if (ms > may && was > 1) {
      this.no = Math.min(this.no, was);
      this.down = true;
      this.step = Math.max(1, was - (ms > may * 2.4 ? 3 : ms > may * 1.5 ? 2 : 1));
    } else if (ms < may * 0.52 && was + 1 < this.no && was < top && !this.down) this.step = was + 1;
    if (this.step === was) this.keep(was);
    return this.step !== was;
  }
  /** one picture while somebody is playing: how long it is since the one before, and how much of that was our own code */
  frame(gap: number, own: number) {
    this.all.push(gap);
    this.own += own;
    this.since += gap;
    if (this.since < 2000) return;
    const a = this.all.sort((x, y) => x - y),
      n = a.length,
      mean = this.since / n,
      least = a[Math.min(n - 1, 3)];
    /* a screen that only wants thirty pictures (a phone that saves power) is no slow machine */
    this.goal = least > 1150 / this.wish && this.cost > 0 && this.cost < least * 0.5 ? least : 1000 / this.wish;
    const late = a.reduce((k, x) => k + (x > this.goal * 1.6 ? 1 : 0), 0) / n,
      mine = this.own / n;
    this.now = { mean, own: mine, slow: a[Math.floor(n * 0.95)] };
    this.all = [];
    this.own = this.since = 0;
    if (!this.auto) return;
    if (mean > this.goal * 1.2 || late > 0.2) {
      this.good = 0;
      if (++this.bad < 2) return;
      this.bad = 0;
      this.busy = mine > this.goal * 0.6;
      this.fails[this.relief]++;
      /* fewer dots do not help a processor */
      this.relief = Math.min(this.busy ? 2 : 4, this.relief + 1);
      this.worst = Math.max(this.worst, this.relief);
    } else {
      this.bad = 0;
      if (mean > this.goal * 1.08) this.good = 0;
      else if (++this.good >= 10 && this.relief && this.fails[this.relief - 1] < 2) {
        this.good = 0;
        this.relief--;
      }
    }
  }
  /** what the picture's own size is multiplied with, for as long as it has to be */
  get scale() {
    return this.relief > 3 ? 0.75 : this.relief > 2 ? 0.87 : 1;
  }
  /** pictures between two drawings of the sun's shadow */
  get every() {
    return this.q.every + (this.relief ? 1 : 0);
  }
  /** is it time for a picture? A fast screen and a phone in the hand only get every second or third turn, and a menu gets half of that */
  due(now: number, calm: boolean) {
    this.wish = (this.touch && !settings.smooth ? 30 : 60) / (calm ? 2 : 1);
    /* screens come in all kinds: sixty means up to a hundred, and never less than sixty where the screen can do it */
    if (now - this.last < (1000 / this.wish) * (this.wish > 30 ? 0.58 : 0.8)) return false;
    this.last = now;
    return true;
  }
  /** dots for one point of the window */
  dots(w: number, h: number, dpr: number) {
    const q = this.q,
      p = Math.min(dpr, q.px),
      most = Math.sqrt((q.dots * 1e6) / (w * h));
    /* never as coarse as that, whatever it costs: 810 lines, or three dots for four points */
    return Math.max(Math.min(p, most), Math.min(p, 0.75, 810 / h));
  }
  /** one word for the settings: what `auto` has come to */
  get word() {
    return this.step < 3 ? 'low' : this.step < 6 ? 'medium' : this.step < 8 ? 'high' : 'ultra';
  }
}
