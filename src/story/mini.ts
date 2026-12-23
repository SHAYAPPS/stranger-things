import * as THREE from 'three';
import { E } from '../core/engine';
import { A, Loop } from '../core/audio';
import { ui } from '../ui/ui';
import { clamp, damp, lerp, rng, smooth, wrapA, PI, TAU } from '../core/util';
import { halo } from '../gfx/fx';
type G = CanvasRenderingContext2D;
const CAP = 'Caprasimo,Georgia,serif',
  OV = 'Overpass,sans-serif',
  PM = "'Permanent Marker',cursive";
const rr = (g: G, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
/** shared plumbing: a canvas over the 3D view, a cursor that works locked, unlocked or by touch, and a promise */
export abstract class Mini<T = void> {
  cv = document.createElement('canvas');
  g: G;
  t = 0;
  private res: ((v: T) => void) | null = null;
  private fn = (dt: number) => this.tick(dt);
  private loops: Loop[] = [];
  help: [string, string][] = [];
  cls = '';
  cx: number;
  cy: number;
  click = false;
  held = false;
  dx = 0;
  dy = 0;
  ended = false;
  private fin = 0;
  private out!: T;
  private px = 0;
  private py = 0;
  private pd = false;
  lookOnly = false;
  bot = 0;
  // ---- help comes in three steps: a sentence, then the next right piece glows, then it is done for you. The bar under the panel asks for them
  /** one sentence for every press of "Help" */
  hints: string[] = [];
  /** does itself from now on, slowly enough to watch */
  self = false;
  /** the panel can be left and tried again later */
  away?: () => void;
  private glow = 0;
  private spark: THREE.Sprite | null = null;
  /** for `hand`: seconds until the next move */
  protected pause = 0.6;
  /** the next right piece: a circle on the panel, or a place in the world for panels that are played by looking round */
  protected piece(): [x: number, y: number, r: number] | THREE.Vector3 | null {
    return null;
  }
  /** what somebody with a calm hand would do now. Every frame while it does itself */
  protected hand(_dt: number) {}
  /** let the next right piece glow for three seconds */
  show() {
    this.glow = 3;
  }
  constructor(
    public W: number,
    public H: number,
  ) {
    const d = Math.min(2, Math.max(1, devicePixelRatio || 1)),
      c = this.cv;
    c.width = W * d;
    c.height = H * d;
    c.style.width = `min(${W}px, 94vw, ${((W / H) * 78).toFixed(1)}vh)`;
    c.style.height = 'auto';
    this.g = c.getContext('2d')!;
    this.g.scale(d, d);
    this.cx = W / 2;
    this.cy = H / 2;
    const at = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
    };
    c.onpointerdown = (e) => {
      const [x, y] = at(e);
      this.px = this.cx = x;
      this.py = this.cy = y;
      this.pd = true;
      this.click = true;
      this.held = true;
      if (e.pointerType !== 'mouse') E.input.dev = 'touch';
      c.setPointerCapture(e.pointerId);
      A.unlock();
    };
    c.onpointermove = (e) => {
      const [x, y] = at(e);
      if (this.pd) {
        this.dx += x - this.px;
        this.dy += y - this.py;
      }
      this.px = this.cx = x;
      this.py = this.cy = y;
    };
    c.onpointerup = c.onpointercancel = () => {
      this.pd = false;
      this.held = false;
    };
  }
  run(): Promise<T> {
    /* for the tests: the panel that is on */
    (globalThis as any).__mini = this;
    const o = { hints: this.hints, show: this.piece() ? () => this.show() : undefined, auto: () => (this.self = true), away: this.away };
    (ui as any).mini(this.cv, this.help, this.cls, o);
    E.hooks.push(this.fn);
    if (this.lookOnly) {
      E.player.lookOnly = true;
      E.player.aiming = 1;
    }
    this.start();
    return new Promise((r) => (this.res = r));
  }
  stop() {
    (globalThis as any).__mini = null;
    E.hooks = E.hooks.filter((h) => h !== this.fn);
    for (const l of this.loops) l.stop(0.25);
    this.loops = [];
    this.spark?.removeFromParent();
    this.spark = null;
    if (this.lookOnly) {
      E.player.lookOnly = false;
      E.player.aiming = 0;
    }
    ui.mini(null);
  }
  protected loop(n: string, o: any = {}) {
    const l = A.loop(n, o);
    this.loops.push(l);
    return l;
  }
  /** finish after a beat so the player sees that it worked */
  protected win(v: T, hold = 0.9) {
    if (this.ended) return;
    this.ended = true;
    this.out = v;
    this.fin = hold;
  }
  private tick(dt: number) {
    if (E.paused) return;
    this.t += dt;
    const i = E.input;
    if (i.locked) {
      const k = 1 / (0.0023 * i.sens);
      this.dx += i.lx * k;
      this.dy += (i.invY ? -i.ly : i.ly) * k;
      this.cx = clamp(this.cx + i.lx * k, 0, this.W);
      this.cy = clamp(this.cy + (i.invY ? -i.ly : i.ly) * k, 0, this.H);
    }
    if (i.hit.has('use') && i.locked) this.click = true;
    if (this.ended) {
      this.fin -= dt;
      if (this.fin <= 0 || this.bot) {
        const r = this.res;
        this.res = null;
        r?.(this.out);
        return;
      }
    }
    if (this.self) {
      if (this.ended) this.held = false;
      else this.hand(dt);
    }
    this.step(dt);
    this.glow = Math.max(0, this.glow - dt);
    const q = this.glow > 0 ? this.piece() : null,
      lit = smooth(0, 0.5, this.glow) * smooth(3, 2.6, this.glow) * (0.7 + 0.3 * Math.sin(this.t * 6));
    if (q instanceof THREE.Vector3) {
      if (!this.spark) E.world?.scene.add((this.spark = halo('#ffcf7a', 1)));
      this.spark!.position.copy(q);
      this.spark!.scale.setScalar(0.11 * q.distanceTo(E.cam.position));
      this.spark!.material.opacity = lit;
    } else if (this.spark) {
      this.spark.removeFromParent();
      this.spark = null;
    }
    if (E.draw) {
      this.g.clearRect(0, 0, this.W, this.H);
      this.draw(this.g);
      if (Array.isArray(q)) {
        const g = this.g;
        g.save();
        g.globalAlpha = lit;
        g.strokeStyle = '#ffe0a0';
        g.shadowColor = '#ffb040';
        g.shadowBlur = 26;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(q[0], q[1], q[2], 0, TAU);
        g.stroke();
        g.stroke();
        g.restore();
      }
      if (i.locked && this.cursor) {
        const g = this.g;
        g.fillStyle = '#fff6e0';
        g.strokeStyle = '#1a1712';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(this.cx, this.cy);
        g.lineTo(this.cx + 5, this.cy + 19);
        g.lineTo(this.cx + 10, this.cy + 13);
        g.lineTo(this.cx + 18, this.cy + 14);
        g.closePath();
        g.fill();
        g.stroke();
      }
    }
    this.click = false;
    this.dx = this.dy = 0;
  }
  cursor = false;
  start() {}
  auto() {
    this.bot = 1;
  }
  abstract step(dt: number): void;
  abstract draw(g: G): void;
}
/** a needle meter with a printed face */
function meter(
  g: G,
  x: number,
  y: number,
  w: number,
  h: number,
  k: number,
  o: { label?: string; red?: number; from?: number; good?: [number, number]; face?: string } = {},
) {
  g.save();
  rr(g, x, y, w, h, 8);
  g.fillStyle = '#17130e';
  g.fill();
  rr(g, x + 6, y + 6, w - 12, h - 12, 5);
  g.clip();
  const f = g.createRadialGradient(x + w / 2, y + h, 10, x + w / 2, y + h * 0.7, w * 0.75);
  f.addColorStop(0, '#fff2c8');
  f.addColorStop(1, o.face || '#e0b866');
  g.fillStyle = f;
  g.fillRect(x, y, w, h);
  const px = x + w / 2,
    py = y + h * 1.12,
    R = h * 0.86,
    a = (v: number) => -PI / 2 + (v - 0.5) * 1.5;
  if (o.good) {
    g.strokeStyle = 'rgba(48,120,82,.75)';
    g.lineWidth = 11;
    g.beginPath();
    g.arc(px, py, R - 3, a(o.good[0]), a(o.good[1]));
    g.stroke();
  }
  g.strokeStyle = '#2a2217';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(px, py, R, a(0), a(1));
  g.stroke();
  if (o.red !== undefined) {
    g.strokeStyle = '#b8301f';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(px, py, R - 1, a(o.red), a(1));
    g.stroke();
  }
  for (let i = 0; i <= 20; i++) {
    const q = a(i / 20),
      l = i % 5 ? 7 : 13;
    g.strokeStyle = '#2a2217';
    g.lineWidth = i % 5 ? 1.2 : 2.2;
    g.beginPath();
    g.moveTo(px + Math.cos(q) * R, py + Math.sin(q) * R);
    g.lineTo(px + Math.cos(q) * (R + l), py + Math.sin(q) * (R + l));
    g.stroke();
  }
  if (o.label) {
    g.fillStyle = '#4a3a22';
    g.font = `700 ${Math.round(h * 0.12)}px ${OV}`;
    g.textAlign = 'center';
    g.fillText(o.label, px, y + h * 0.78);
  }
  const q = a(clamp(k, -0.04, 1.06));
  g.strokeStyle = 'rgba(0,0,0,.25)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(px + 3, py + 4);
  g.lineTo(px + Math.cos(q) * (R + 6) + 3, py + Math.sin(q) * (R + 6) + 4);
  g.stroke();
  g.strokeStyle = '#a3261a';
  g.lineWidth = 2.6;
  g.beginPath();
  g.moveTo(px, py);
  g.lineTo(px + Math.cos(q) * (R + 8), py + Math.sin(q) * (R + 8));
  g.stroke();
  const gl = g.createLinearGradient(x, y, x + w * 0.5, y + h);
  gl.addColorStop(0, 'rgba(255,255,255,.32)');
  gl.addColorStop(0.35, 'rgba(255,255,255,.05)');
  gl.addColorStop(0.36, 'rgba(255,255,255,0)');
  g.fillStyle = gl;
  g.fillRect(x, y, w, h);
  g.restore();
}
const screw = (g: G, x: number, y: number, r = 6) => {
  g.fillStyle = '#8f8a7c';
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  g.strokeStyle = '#3a362e';
  g.lineWidth = 1.6;
  const a = (x * 7 + y) % 3;
  g.beginPath();
  g.moveTo(x - Math.cos(a) * r * 0.75, y - Math.sin(a) * r * 0.75);
  g.lineTo(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75);
  g.stroke();
};
/** a line of writing, centered, with its *stressed* words in italics */
function stressed(g: G, t: string, x: number, y: number, size: number, font: string) {
  const parts = t.split('*'),
    set = (i: number) => (g.font = `${i % 2 ? 'italic ' : ''}400 ${size}px ${font}`),
    w = parts.map((p, i) => (set(i), g.measureText(p).width));
  let at = x - w.reduce((a, b) => a + b, 0) / 2;
  g.textAlign = 'left';
  parts.forEach((p, i) => {
    set(i);
    g.fillText(p, at, y);
    at += w[i];
  });
}
/** a message cut into phrases of at most `max` letters, with the place of each in the whole */
function phrases(t: string, max = 34) {
  const out: { t: string; a: number; b: number }[] = [];
  let a = 0;
  for (const s of t.match(/[^.?!]+[.?!]+\s*|[^.?!]+$/g) || [t]) {
    const l = out[out.length - 1];
    if (l && l.t.length + s.trim().length < max - 6) l.t = t.slice(l.a, a + s.length).trim();
    else {
      let r = s;
      while (r.trim().length > max) {
        const k = r.lastIndexOf(' ', max);
        out.push({ t: r.slice(0, k).trim(), a: a + s.length - r.length, b: 0 });
        r = r.slice(k + 1);
      }
      out.push({ t: r.trim(), a: a + s.length - r.length, b: 0 });
    }
    a += s.length;
  }
  out.forEach((w, i) => (w.b = out[i + 1]?.a ?? t.length));
  return out;
}
const angTo = (p: THREE.Vector3) => {
  const f = new THREE.Vector3();
  E.cam.getWorldDirection(f);
  return Math.acos(clamp(f.dot(p.clone().sub(E.cam.position).normalize()), -1, 1));
};
const aimAt = (p: THREE.Vector3, k = 1) => {
  const P = E.player,
    d = p.clone().sub(E.cam.position),
    y = Math.atan2(d.x, d.z),
    c = -Math.atan2(d.y, Math.hypot(d.x, d.z));
  P.cy += wrapA(y - P.cy) * k;
  P.cp += (c - P.cp) * k;
};
/** a line of words cut in two where it hurts least */
const halves = (s: string): [string, string] => {
  const m = s.length / 2,
    i = [...s.matchAll(/ /g)].map((x) => x.index!).sort((a, b) => Math.abs(a - m) - Math.abs(b - m))[0];
  return i ? [s.slice(0, i), s.slice(i + 1)] : [s, ''];
};
/** JUNE. Point the mic, watch the needle, hold to roll tape. */
export class Rec extends Mini<void> {
  lvl = 0;
  k = 0;
  rolling = false;
  spin = 0;
  hiss!: Loop;
  lookOnly = true;
  cls = 'low';
  /** how well it is aimed, 0 to 1 */
  near = 0;
  /** with the headphones on the world steps back, and what she points at comes near (src/core/sound/ears.ts) */
  protected ears: any = null;
  /** `dead`: it can be heard, and the needle does not move. `onRoll`: how much of it is on tape, 0 to 1 */
  hints = ['The needle climbs when the mic points the right way.', 'When it stands high, hold the button down and keep still.'];
  constructor(public o: { p: THREE.Vector3 | (() => THREE.Vector3); name: string; need?: number; dead?: boolean; onRoll?: (k: number) => void }) {
    super(640, 208);
    this.help = [
      ['Mouse', 'Point the mic'],
      ['use', 'Hold to record'],
    ];
    if (E.input.dev === 'touch') this.help = [['Drag', 'Point the mic. Keep a finger on the recorder to record']];
  }
  get pt() {
    return typeof this.o.p === 'function' ? this.o.p() : this.o.p;
  }
  start() {
    this.hiss = this.loop('static', { v: 0.0 });
    A.sfx('switch', { v: 0.5 });
    this.ears = (A as any).headphones?.(true) ?? null;
  }
  stop() {
    super.stop();
    if (this.ears) (A as any).headphones(false);
  }
  /** how well it is aimed, and what the needle makes of it */
  protected aim() {
    return smooth(0.42, 0.07, angTo(this.pt));
  }
  protected needle() {
    return this.near * (0.82 + 0.1 * Math.sin(this.t * 9.1) + 0.08 * Math.sin(this.t * 23)) + 0.05;
  }
  step(dt: number) {
    this.near = this.aim();
    this.lvl = damp(this.lvl, this.o.dead ? 0.05 : this.needle(), 9, dt);
    const h = (E.input.down.has('use') || this.held) && !this.ended;
    if (h !== this.rolling) {
      this.rolling = h;
      A.sfx('button', { v: 0.7, r: h ? 1 : 0.8 });
    }
    if (h) {
      this.spin += dt * 3;
      if (this.near > 0.55) this.k += dt / (this.o.need ?? 3.2);
      else if (this.near < 0.2) this.k = Math.max(0, this.k - dt * 0.12);
      this.o.onRoll?.(this.k);
      if (this.k >= 1) {
        A.sfx('button', { r: 0.8 });
        A.sfx('uiok');
        this.win(undefined, 1.1);
      }
    }
    this.hiss.vol(this.ears ? 0 : h ? 0.018 : 0.006, 0.1);
  }
  piece() {
    return this.pt;
  }
  hand(dt: number) {
    aimAt(this.pt, 1 - Math.exp(-1.7 * dt));
    this.held = this.near > 0.8;
  }
  auto() {
    this.bot = 1;
    aimAt(this.pt);
    E.input.down.add('use');
  }
  draw(g: G) {
    const W = this.W,
      H = this.H;
    rr(g, 6, 10, W - 12, H - 16, 18);
    const b = g.createLinearGradient(0, 0, 0, H);
    b.addColorStop(0, '#e87a38');
    b.addColorStop(1, '#b84e1c');
    g.fillStyle = b;
    g.fill();
    g.strokeStyle = 'rgba(255,220,180,.5)';
    g.lineWidth = 2;
    rr(g, 8, 12, W - 16, H - 20, 16);
    g.stroke();
    for (const [x, y] of [
      [24, 28],
      [W - 24, 28],
      [24, H - 24],
      [W - 24, H - 24],
    ])
      screw(g, x, y, 5);
    rr(g, 44, 32, 300, 138, 10);
    g.fillStyle = '#1c1916';
    g.fill();
    rr(g, 56, 44, 276, 114, 6);
    g.fillStyle = '#e8dfc8';
    g.fill();
    g.fillStyle = '#c8502f';
    g.fillRect(56, 104, 276, 8);
    g.fillStyle = '#e0a030';
    g.fillRect(56, 112, 276, 6);
    g.save();
    g.beginPath();
    g.rect(60, 46, 268, 30);
    g.clip();
    g.fillStyle = '#23345c';
    g.font = `400 22px ${PM}`;
    g.textAlign = 'left';
    let n = Math.ceil(this.o.name.length * clamp(this.k * 1.25));
    if (g.measureText(this.o.name).width < 258) g.fillText(this.o.name.slice(0, n), 66, 69);
    else {
      /* a long name goes on two lines, smaller */
      g.font = `400 14px ${PM}`;
      const [a, b] = halves(this.o.name);
      g.fillText(a.slice(0, n), 66, 58);
      n -= a.length;
      if (n > 0) g.fillText(b.slice(0, n), 66, 73);
    }
    g.restore();
    g.strokeStyle = '#b0a486';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(64, 77);
    g.lineTo(324, 77);
    g.stroke();
    rr(g, 116, 84, 156, 50, 25);
    g.fillStyle = '#2a2622';
    g.fill();
    for (const s of [0, 1]) {
      const x = 144 + s * 100,
        R = lerp(s ? 11 : 22, s ? 22 : 11, this.k);
      g.fillStyle = '#5a3a22';
      g.beginPath();
      g.arc(x, 109, R, 0, TAU);
      g.fill();
      g.fillStyle = '#efe6cc';
      g.beginPath();
      g.arc(x, 109, 9.5, 0, TAU);
      g.fill();
      g.strokeStyle = '#2a2622';
      g.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const a = this.spin + (i / 6) * TAU;
        g.beginPath();
        g.moveTo(x + Math.cos(a) * 5, 109 + Math.sin(a) * 5);
        g.lineTo(x + Math.cos(a) * 9, 109 + Math.sin(a) * 9);
        g.stroke();
      }
    }
    meter(g, 362, 32, 178, 106, this.lvl, { label: 'VU', red: 0.9, good: [0.55, 0.9] });
    g.fillStyle = this.rolling ? '#ff3a24' : '#5a1810';
    if (this.rolling) {
      g.shadowColor = '#ff3a24';
      g.shadowBlur = 22;
    }
    g.beginPath();
    g.arc(580, 62, 13, 0, TAU);
    g.fill();
    g.shadowBlur = 0;
    g.fillStyle = '#2a120a';
    g.font = `800 15px ${OV}`;
    g.textAlign = 'center';
    g.fillText('REC', 580, 96);
    rr(g, 362, 148, 246, 20, 10);
    g.fillStyle = 'rgba(30,14,6,.55)';
    g.fill();
    if (this.k > 0) {
      rr(g, 365, 151, 240 * clamp(this.k), 14, 7);
      g.fillStyle = this.near > 0.55 ? '#ffe3a0' : '#c8946a';
      g.fill();
    }
  }
}
/** VIC. A loop antenna goes quiet when it points at the thing you are looking for. */
export class Bearing extends Mini<number> {
  /** how close to the spot counts: the same for what it says and for what it accepts (radians) */
  static near = 0.1;
  s = 0;
  car!: Loop;
  hiss!: Loop;
  lookOnly = true;
  cls = 'low';
  ok = 0;
  miss = 0;
  mark = -1;
  hints = ['The voice goes quiet when the loop points straight at it.', 'Swing slowly past the quiet spot. Then come back, and mark it.'];
  constructor(
    public p: THREE.Vector3,
    public name = '',
  ) {
    super(680, 214);
    this.help = [
      ['Mouse', 'Swing the loop'],
      ['use', 'Mark it when the voice goes quietest'],
    ];
    if (E.input.dev === 'touch') this.help = [['Drag', 'Swing the loop. Tap the dial when it goes quietest']];
  }
  get d() {
    const P = E.player.pos;
    return wrapA(Math.atan2(this.p.x - P.x, this.p.z - P.z) - E.player.cy);
  }
  start() {
    this.car = this.loop('carrier', { v: 0.05 });
    this.hiss = this.loop('static', { v: 0.04 });
  }
  step(dt: number) {
    const a = Math.abs(this.d),
      q = clamp(Math.pow(Math.abs(Math.sin(this.d)), 0.62) + (a > PI / 2 ? 0.3 : 0));
    this.s = damp(this.s, clamp(q + 0.05 * Math.sin(this.t * 17) + 0.04 * Math.sin(this.t * 31) + 0.04), 8, dt);
    this.car.vol(0.01 + 0.075 * this.s, 0.05);
    this.hiss.vol(0.05 - 0.03 * this.s, 0.05);
    this.car.rate(1 + 0.03 * Math.sin(this.t * 2));
    this.miss = Math.max(0, this.miss - dt);
    if ((E.input.hit.has('use') || (this.click && !E.input.locked)) && !this.ended) {
      if (a < Bearing.near) {
        this.mark = this.deg(E.player.cy);
        A.sfx('bell', { v: 0.35, r: 1.5 });
        this.win(this.mark, 1.2);
      } else {
        this.miss = 1.2;
        A.sfx('zap', { v: 0.4 });
      }
    }
  }
  deg(y: number) {
    return (Math.round((180 - (y * 180) / PI) % 360) + 360) % 360;
  }
  piece() {
    const y = E.player.cy + this.d,
      p = E.cam.position;
    return new THREE.Vector3(p.x + Math.sin(y) * 14, p.y, p.z + Math.cos(y) * 14);
  }
  hand(dt: number) {
    const d = this.d;
    E.player.cy += clamp(d * 1.6, -0.6, 0.6) * dt;
    if (Math.abs(d) < 0.03 && (this.pause -= dt) < 0) E.input.hit.add('use');
  }
  auto() {
    this.bot = 1;
    E.player.cy += this.d;
    E.input.hit.add('use');
  }
  draw(g: G) {
    const W = this.W,
      H = this.H;
    rr(g, 6, 8, W - 12, H - 14, 14);
    const b = g.createLinearGradient(0, 0, 0, H);
    b.addColorStop(0, '#46645a');
    b.addColorStop(1, '#2a4038');
    g.fillStyle = b;
    g.fill();
    g.strokeStyle = 'rgba(220,240,220,.3)';
    g.lineWidth = 2;
    g.stroke();
    for (const [x, y] of [
      [22, 24],
      [W - 22, 24],
      [22, H - 22],
      [W - 22, H - 22],
    ])
      screw(g, x, y, 5);
    meter(g, 40, 28, 210, 124, this.s, { label: 'Signal', good: [0, 0.14] });
    rr(g, 270, 28, W - 310, 74, 8);
    g.fillStyle = '#14100b';
    g.fill();
    g.save();
    rr(g, 276, 34, W - 322, 62, 5);
    g.clip();
    g.fillStyle = '#efe2c4';
    g.fillRect(276, 34, W, 62);
    const D = this.deg(E.player.cy),
      mx = 276 + (W - 322) / 2;
    g.textAlign = 'center';
    for (let i = -60; i <= 60; i++) {
      const v = (((D + i) % 360) + 360) % 360;
      const x = mx + i * 6.2 - (((((180 - (E.player.cy * 180) / PI) % 360) + 360) % 360) - D) * 6.2;
      if (v % 5) continue;
      const big = v % 15 === 0;
      g.strokeStyle = '#2a2217';
      g.lineWidth = big ? 2.2 : 1.2;
      g.beginPath();
      g.moveTo(x, 34);
      g.lineTo(x, 34 + (big ? 20 : 12));
      g.stroke();
      if (big) {
        const c = ({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' } as any)[v];
        g.fillStyle = c ? '#b8301f' : '#2a2217';
        g.font = c ? `400 26px ${CAP}` : `600 16px ${OV}`;
        g.fillText(c || String(v), x, c ? 82 : 78);
      }
    }
    g.restore();
    g.fillStyle = '#ffb454';
    g.beginPath();
    g.moveTo(mx - 9, 26);
    g.lineTo(mx + 9, 26);
    g.lineTo(mx, 44);
    g.fill();
    g.strokeStyle = 'rgba(200,60,30,.8)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(mx, 44);
    g.lineTo(mx, 96);
    g.stroke();
    g.fillStyle = '#efe2c4';
    g.textAlign = 'left';
    g.font = `600 20px ${OV}`;
    g.fillText(
      this.ended
        ? `${this.name}: ${this.mark} degrees`
        : this.miss > 0
          ? 'Too loud. Keep swinging.'
          : Math.abs(this.d) < Bearing.near
            ? 'There. That is the quiet spot.'
            : 'Find the quiet spot',
      272,
      140,
    );
    g.fillStyle = 'rgba(239,226,196,.7)';
    g.font = `400 16px ${OV}`;
    g.fillText('A loop goes silent when it points straight at the source.', 272, 166);
  }
}
/** The kids' map. Red pencil, three lines, one very bad place for them to meet. */
export class Chart extends Mini<void> {
  k = 0;
  cursor = false;
  constructor(
    public n: number,
    public from = 0,
  ) {
    super(900, 620);
    this.cls = 'dimmed';
    this.help = [['use', 'Fold it up']];
    this.k = from;
  }
  static P: [number, number, string][] = [
    [196, 142, 'Station'],
    [640, 214, 'Town hall'],
    [420, 236, 'Pier'],
  ];
  static X: [number, number] = [470, 470];
  step(dt: number) {
    const p = this.k;
    this.k = Math.min(this.n, this.k + dt * 0.8);
    if (Math.floor(p) !== Math.floor(this.k) || (p < this.k && p === this.from)) A.sfx('paper', { v: 0.4 });
    if (this.t > 0.6 && (E.input.hit.has('use') || E.input.hit.has('skip') || (this.click && !E.input.locked)) && this.k >= this.n)
      this.win(undefined, 0);
  }
  hand(dt: number) {
    if (this.k >= this.n && (this.pause -= dt) < -1) E.input.hit.add('use');
  }
  auto() {
    this.bot = 1;
    this.k = this.n;
    this.t = 1;
    E.input.hit.add('use');
  }
  draw(g: G) {
    chart(g, this.W, this.H, this.k);
  }
}
export function chart(g: G, W: number, H: number, k: number) {
  const r = rng(4);
  g.save();
  g.fillStyle = '#efe2c4';
  g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.07;
  for (let i = 0; i < 500; i++) {
    g.fillStyle = r() < 0.5 ? '#7a5a2a' : '#fff';
    g.fillRect(r() * W, r() * H, r.r(1, 40), 1);
  }
  g.globalAlpha = 1;
  for (const x of [W / 3, (2 * W) / 3]) {
    const f = g.createLinearGradient(x - 9, 0, x + 9, 0);
    f.addColorStop(0, 'rgba(90,60,20,0)');
    f.addColorStop(0.5, 'rgba(90,60,20,.22)');
    f.addColorStop(1, 'rgba(255,255,255,.12)');
    g.fillStyle = f;
    g.fillRect(x - 9, 0, 18, H);
  }
  const shore = [
    [0, 300],
    [90, 286],
    [190, 262],
    [300, 272],
    [400, 262],
    [520, 270],
    [640, 262],
    [760, 282],
    [900, 300],
  ];
  g.beginPath();
  g.moveTo(shore[0][0], shore[0][1]);
  for (let i = 1; i < shore.length; i++) {
    const [a, b] = shore[i - 1],
      [c, d] = shore[i];
    g.quadraticCurveTo(a + 30, b + 6, (a + c) / 2, (b + d) / 2);
  }
  g.lineTo(W, 300);
  g.lineTo(W, H);
  g.lineTo(0, H);
  g.closePath();
  g.fillStyle = '#a9c4c0';
  g.fill();
  g.strokeStyle = '#23345c';
  g.lineWidth = 4;
  g.stroke();
  g.strokeStyle = 'rgba(35,52,92,.35)';
  g.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const x = r.r(30, W - 90),
      y = r.r(330, H - 40);
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 14, y - 9, x + 28, y);
    g.quadraticCurveTo(x + 42, y + 9, x + 56, y);
    g.stroke();
  }
  const ink = (t: string, x: number, y: number, s = 22, c = '#23345c', a = 0) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = c;
    g.font = `400 ${s}px ${PM}`;
    g.textAlign = 'center';
    g.fillText(t, 0, 0);
    g.restore();
  };
  g.strokeStyle = '#5a4a30';
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(40, 232);
  g.quadraticCurveTo(400, 206, 870, 238);
  g.stroke();
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(150, 160);
  g.lineTo(790, 168);
  g.stroke();
  g.setLineDash([12, 10]);
  g.beginPath();
  g.moveTo(560, 60);
  g.quadraticCurveTo(540, 220, 520, 292);
  g.quadraticCurveTo(496, 400, 474, 520);
  g.stroke();
  g.setLineDash([]);
  ink('Main Street', 330, 156, 20, '#5a4a30');
  ink('Shoreline Road', 700, 220, 19, '#5a4a30', 0.05);
  ink('Old Road 9', 590, 100, 20, '#5a4a30', 1.4);
  ink('Marrow', 300, 74, 44);
  ink('the lake', 720, 420, 34, '#3a5a72');
  ink('Dam', 96, 420, 26);
  g.fillStyle = '#5a4a30';
  g.fillRect(40, 340, 16, 150);
  ink('our house', 250, 252, 19, '#b8402c');
  g.fillStyle = '#b8402c';
  g.fillRect(214, 218, 13, 11);
  g.strokeStyle = '#5a4a30';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(420, 240);
  g.lineTo(420, 292);
  g.stroke();
  for (const [x, y, n] of Chart.P) {
    g.fillStyle = '#23345c';
    g.beginPath();
    g.arc(x, y, 7, 0, TAU);
    g.fill();
    ink(n, x, y - 16, 20);
  }
  const [X, Y] = Chart.X;
  for (let i = 0; i < 3; i++) {
    const q = clamp(k - i);
    if (q <= 0) continue;
    const [a, b] = Chart.P[i],
      L = 1.18,
      x = lerp(a, a + (X - a) * L, q),
      y = lerp(b, b + (Y - b) * L, q);
    g.strokeStyle = '#c8321e';
    g.lineWidth = 3.4;
    g.beginPath();
    g.moveTo(a, b);
    const m = [(a + x) / 2 + 2, (b + y) / 2 - 2];
    g.quadraticCurveTo(m[0], m[1], x, y);
    g.stroke();
  }
  if (k > 2.95) {
    g.strokeStyle = '#c8321e';
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(X, Y, 30, 25, 0.2, 0.3, TAU + 0.6);
    g.stroke();
    ink('OLD MARROW', X + 150, Y + 36, 27, '#c8321e', -0.03);
    ink('(church?)', X + 140, Y + 64, 20, '#c8321e', -0.03);
  }
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7);
  v.addColorStop(0, 'rgba(60,36,10,0)');
  v.addColorStop(1, 'rgba(60,36,10,.36)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
  g.restore();
}
/** VIC. A dial, a magic eye, and somebody very small a long way down. */
export class Tuner extends Mini<void> {
  f: number;
  k = 0;
  hiss!: Loop;
  car!: Loop;
  prox = 0;
  private vel = 0;
  private said = new Set<number>();
  lost = 0;
  /** the message, one phrase to a line, in the order in which it is spoken */
  private rows: { t: string; a: number; b: number }[] = [];
  /** the station going past, and how long its name still stands there */
  private pass = '';
  private passT = 0;
  hints = ['Go slowly up the dial. Under the hiss there is somebody.', 'The voice drifts. Follow it, a little at a time.'];
  constructor(
    public o: {
      target: number;
      text: string;
      name?: string;
      start?: number;
      drift?: number;
      need?: number;
      others?: [number, string][];
      onOther?: (s: string) => void;
    },
  ) {
    super(960, 430);
    this.rows = phrases(o.text);
    this.f = o.start ?? 760;
    this.cls = 'dimmed';
    this.help = [
      ['A', 'Down the dial'],
      ['D', 'Up the dial'],
      ['Mouse', 'Fine tune'],
    ];
    if (E.input.dev === 'touch') this.help = [['Drag', 'Turn the dial']];
  }
  start() {
    this.hiss = this.loop('static', { v: 0.12 });
    this.car = this.loop('carrier', { v: 0 });
    A.sfx('dial', { v: 0.5 });
  }
  get tf() {
    return this.o.target + (this.o.drift ?? 9) * Math.sin(this.t * 0.55) * (0.4 + 0.6 * Math.sin(this.t * 0.23 + 1));
  }
  step(dt: number) {
    const i = E.input,
      x = i.mx + (i.down.has('right') ? 0 : 0);
    this.vel = damp(this.vel, x * 190, 5, dt);
    this.f = clamp(this.f + this.vel * dt * (1 - 0.55 * this.prox) + this.dx * 0.32, 540, 1610);
    const d = Math.abs(this.f - this.tf);
    this.prox = damp(this.prox, smooth(30, 3, d), 8, dt);
    if (!this.ended) {
      if (d < 8) this.k = Math.min(1, this.k + dt / (this.o.need ?? 6));
      else this.k = Math.max(0, this.k - dt * 0.05);
      if (this.k >= 1) {
        this.win(undefined, 1.6);
        A.sfx('chime', { v: 0.5 });
      }
    }
    this.hiss.vol(0.13 * (1 - 0.82 * this.prox * (0.4 + 0.6 * this.k)), 0.06);
    this.car.vol(0.07 * this.prox, 0.06);
    this.car.rate(clamp(1 + (this.f - this.tf) * 0.012, 0.4, 2));
    (this.o.others || []).forEach(([q, s], n) => {
      if (Math.abs(this.f - q) < 9 && !this.ended) {
        this.pass = s;
        this.passT = 2.4;
        if (!this.said.has(n)) {
          this.said.add(n);
          this.o.onOther?.(s);
        }
      }
    });
    this.passT = Math.max(0, this.passT - dt);
  }
  piece(): [number, number, number] {
    return [84 + ((this.tf - 540) / 1070) * 572, 129, 34];
  }
  hand(dt: number) {
    this.f += clamp(this.tf - this.f, -90 * dt, 90 * dt);
  }
  auto() {
    this.bot = 1;
    this.f = this.tf;
    this.k = Math.min(1, this.k + 0.05);
  }
  draw(g: G) {
    const W = this.W,
      H = this.H,
      r = rng((this.t * 14) | 0);
    rr(g, 8, 8, W - 16, H - 16, 16);
    const b = g.createLinearGradient(0, 0, 0, H);
    b.addColorStop(0, '#4b4f4a');
    b.addColorStop(1, '#2b2f2c');
    g.fillStyle = b;
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,.18)';
    g.lineWidth = 2;
    g.stroke();
    for (const [x, y] of [
      [28, 28],
      [W - 28, 28],
      [28, H - 28],
      [W - 28, H - 28],
    ])
      screw(g, x, y, 7);
    rr(g, 50, 44, 640, 170, 10);
    g.fillStyle = '#120d08';
    g.fill();
    g.save();
    rr(g, 58, 52, 624, 154, 6);
    g.clip();
    const f = g.createLinearGradient(0, 52, 0, 206);
    f.addColorStop(0, '#ffce78');
    f.addColorStop(1, '#e08a2e');
    g.fillStyle = f;
    g.fillRect(58, 52, 624, 154);
    const X = (v: number) => 84 + ((v - 540) / 1070) * 572;
    g.fillStyle = g.strokeStyle = '#3a200a';
    g.textAlign = 'center';
    for (let v = 540; v <= 1610; v += 10) {
      const L = v % 100 === 0 ? 30 : v % 50 === 0 ? 20 : 10;
      g.lineWidth = v % 100 === 0 ? 2.4 : 1.1;
      g.beginPath();
      g.moveTo(X(v), 96);
      g.lineTo(X(v), 96 + L);
      g.stroke();
      if (v % 200 === 0 || v === 540) {
        g.font = `800 21px ${OV}`;
        g.fillText(String(v / 10), X(v), 154);
      }
    }
    g.font = `400 22px ${CAP}`;
    g.textAlign = 'left';
    g.fillText('Standard Broadcast', 84, 84);
    g.textAlign = 'right';
    g.font = `600 15px ${OV}`;
    g.fillText('kilocycles x 10', 656, 84);
    g.fillStyle = '#7a2a12';
    g.font = `800 15px ${OV}`;
    g.textAlign = 'center';
    g.fillText('WMRW', X(1310), 182);
    g.beginPath();
    g.moveTo(X(1310), 160);
    g.lineTo(X(1310) - 5, 168);
    g.lineTo(X(1310) + 5, 168);
    g.fill();
    g.fillStyle = 'rgba(60,20,0,.25)';
    g.fillRect(X(this.f) + 3, 52, 4, 154);
    g.fillStyle = '#c8241a';
    g.fillRect(X(this.f) - 2, 52, 4, 154);
    const gl = g.createLinearGradient(58, 52, 300, 206);
    gl.addColorStop(0, 'rgba(255,255,255,.35)');
    gl.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.fillStyle = gl;
    g.fillRect(58, 52, 624, 154);
    g.restore();
    const ex = 812,
      ey = 130,
      R = 80;
    g.fillStyle = '#0d0f0d';
    g.beginPath();
    g.arc(ex, ey, R + 12, 0, TAU);
    g.fill();
    const open = lerp(1.15, 0.03, this.prox) + 0.03 * Math.sin(this.t * 21);
    const eg = g.createRadialGradient(ex, ey, 18, ex, ey, R);
    eg.addColorStop(0, '#2a7a4a');
    eg.addColorStop(0.5, '#5af0a0');
    eg.addColorStop(1, '#1f9a5a');
    g.fillStyle = eg;
    g.shadowColor = '#46ff9a';
    g.shadowBlur = 26;
    g.beginPath();
    g.moveTo(ex, ey);
    g.arc(ex, ey, R, PI / 2 + open / 2, PI / 2 - open / 2 + TAU);
    g.closePath();
    g.fill();
    g.shadowBlur = 0;
    g.fillStyle = '#0a0c0a';
    g.beginPath();
    g.arc(ex, ey, 21, 0, TAU);
    g.fill();
    rr(g, 50, 232, 640, 168, 8);
    g.fillStyle = '#081210';
    g.fill();
    g.save();
    rr(g, 50, 232, 640, 168, 8);
    g.clip();
    g.strokeStyle = 'rgba(120,220,180,.13)';
    g.lineWidth = 1;
    for (let x = 50; x < 690; x += 32) {
      g.beginPath();
      g.moveTo(x, 232);
      g.lineTo(x, 400);
      g.stroke();
    }
    for (let y = 232; y < 400; y += 24) {
      g.beginPath();
      g.moveTo(50, y);
      g.lineTo(690, y);
      g.stroke();
    }
    /* the trace lies high while there is something to read below it */
    const up = this.prox * smooth(0, 0.06, this.k),
      ty = lerp(316, 256, up);
    g.strokeStyle = '#7dffc4';
    g.lineWidth = 2.2;
    g.beginPath();
    for (let x = 0; x <= 640; x += 3) {
      const nz = (r() - 0.5) * 92 * (1 - this.prox * 0.9),
        s = Math.sin(x * 0.045 + this.t * 6) * Math.sin(x * 0.013 + this.t * 2.2) * lerp(40, 15, up) * this.prox;
      g.lineTo(50 + x, ty + nz * 0.6 + s);
    }
    g.stroke();
    /* three lines at a time: the one being spoken, and the two before it */
    const n = this.o.text.length,
      at = clamp(this.k * 1.04) * n,
      q = rng(((this.t * 9) | 0) + 3),
      clear = smooth(0.1, 0.8, this.prox + (this.ended ? 1 : 0));
    const cur = Math.max(
      0,
      this.rows.findIndex((w) => at < w.b),
    );
    const last = at >= n ? this.rows.length - 1 : cur,
      first = Math.max(0, last - 2);
    for (let i = first; i <= last; i++) {
      const w = this.rows[i];
      let s = '';
      for (let j = 0; j < w.t.length; j++) {
        const c = w.t[j];
        s += c === ' ' || c === '*' || (w.a + j < at && (j * 0.618) % 1 < clear * 1.02) ? c : q() < 0.6 ? '\u00b7' : q.pick(['-', '~', '_']);
      }
      g.globalAlpha = (0.15 + 0.85 * this.prox) * (i === last ? 1 : i === last - 1 ? 0.62 : 0.4);
      g.fillStyle = '#ffecc4';
      stressed(g, s, 370, 302 + (i - first) * 40, 34, CAP);
    }
    if (this.passT > 0 && this.k < 0.05) {
      g.globalAlpha = Math.min(1, this.passT);
      g.fillStyle = '#8fc4ae';
      stressed(g, this.pass, 370, 384, 27, OV);
    }
    g.globalAlpha = 1;
    g.restore();
    const kx = 812,
      ky = 312;
    g.save();
    g.translate(kx, ky);
    g.rotate(this.f * 0.05);
    g.fillStyle = '#16181a';
    g.beginPath();
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU,
        R2 = i % 2 ? 66 : 61;
      g.lineTo(Math.cos(a) * R2, Math.sin(a) * R2);
    }
    g.fill();
    const kg = g.createRadialGradient(-16, -18, 4, 0, 0, 52);
    kg.addColorStop(0, '#c8c8be');
    kg.addColorStop(1, '#6a6c66');
    g.fillStyle = kg;
    g.beginPath();
    g.arc(0, 0, 48, 0, TAU);
    g.fill();
    g.fillStyle = '#1a1a18';
    g.beginPath();
    g.arc(0, -33, 7, 0, TAU);
    g.fill();
    g.restore();
    rr(g, 716, 392, 192, 10, 5);
    g.fillStyle = 'rgba(0,0,0,.5)';
    g.fill();
    rr(g, 716, 392, 192 * this.k, 10, 5);
    g.fillStyle = '#ffb454';
    g.fill();
  }
}
/** DEZ. Turn the copper until the power gets where it is going. */
export class Wires extends Mini<void> {
  n: number;
  m: number[] = [];
  a: number[] = [];
  want: number[] = [];
  rot: number[] = [];
  on: boolean[] = [];
  src: number;
  loads: number[];
  sel = 0;
  S: number;
  ox: number;
  oy: number;
  hum!: Loop;
  cursor = true;
  private lit = 0;
  moved = 0;
  private keyT = 0;
  fixed = new Set<number>();
  hints = ['The power comes in on the left. It has to get out on the right.', 'Follow the bright copper to where it ends, and turn the tile there.'];
  constructor(
    public o: {
      n?: number;
      seed: number;
      loads: string[];
      source?: string;
      title?: string;
      /** one of the loads has just got its power, or lost it again: for somebody who calls it out */
      on?: (load: string, lit: boolean) => void;
    },
  ) {
    super(940, 640);
    this.cls = 'dimmed';
    const n = (this.n = o.n ?? 5),
      r = rng(o.seed);
    this.help = [
      ['Mouse', 'Pick a tile'],
      ['use', 'Turn it'],
      ['W A S D', 'Move by keys'],
    ];
    if (E.input.dev === 'touch') this.help = [['Tap', 'Turn a tile']];
    this.S = Math.min(96, Math.floor(486 / n));
    this.ox = (940 - n * this.S) / 2;
    this.oy = 106;
    const N = n * n,
      link = new Array(N).fill(0),
      vis = new Array(N).fill(false);
    const st = [r.i(0, N - 1)];
    vis[st[0]] = true;
    while (st.length) {
      const c = st[r() < 0.7 ? st.length - 1 : r.i(0, st.length - 1)],
        x = c % n,
        y = (c / n) | 0;
      const nb: [number, number, number][] = [];
      if (y > 0 && !vis[c - n]) nb.push([c - n, 1, 4]);
      if (x < n - 1 && !vis[c + 1]) nb.push([c + 1, 2, 8]);
      if (y < n - 1 && !vis[c + n]) nb.push([c + n, 4, 1]);
      if (x > 0 && !vis[c - 1]) nb.push([c - 1, 8, 2]);
      if (!nb.length) {
        st.splice(st.indexOf(c), 1);
        continue;
      }
      const [d, p, q] = r.pick(nb);
      link[c] |= p;
      link[d] |= q;
      vis[d] = true;
      st.push(d);
    }
    this.src = r.i(0, n - 1);
    const k = o.loads.length;
    this.loads = o.loads.map((_, i) => clamp(Math.round(((i + 0.5) / k) * n - 0.5), 0, n - 1));
    link[this.src * n] |= 8;
    for (const l of this.loads) link[l * n + n - 1] |= 2;
    const bits = (v: number) => (v & 1) + ((v >> 1) & 1) + ((v >> 2) & 1) + ((v >> 3) & 1);
    for (let ch = true; ch;) {
      ch = false;
      for (let c = 0; c < N; c++)
        if (bits(link[c]) === 1) {
          const v = link[c],
            d = v === 1 ? c - n : v === 2 ? c + 1 : v === 4 ? c + n : c - 1;
          link[d] &= ~(v === 1 ? 4 : v === 2 ? 8 : v === 4 ? 1 : 2);
          link[c] = 0;
          ch = true;
        }
    }
    for (let c = 0; c < N; c++) {
      const live = link[c] !== 0;
      this.m[c] = live ? link[c] : r() < 0.62 ? r.pick([5, 3, 3, 5, 7]) : 0;
      this.want[c] = 0;
      const t = live ? r.i(1, 3) : r.i(0, 3);
      this.rot[c] = this.m[c] === 15 ? 0 : t;
      this.a[c] = this.rot[c];
    }
    this.flow();
    if (this.solved()) {
      this.rot[this.src * n] = (this.rot[this.src * n] + 1) % 4;
      this.flow();
    }
  }
  static turn(v: number, k: number) {
    for (k = ((k % 4) + 4) % 4; k > 0; k--) v = ((v << 1) & 15) | (v >> 3);
    return v;
  }
  mask(c: number) {
    return Wires.turn(this.m[c], this.rot[c]);
  }
  flow() {
    const n = this.n,
      on = (this.on = new Array(n * n).fill(false));
    const s = this.src * n;
    if (!(this.mask(s) & 8)) return;
    const q = [s];
    on[s] = true;
    while (q.length) {
      const c = q.pop()!,
        v = this.mask(c),
        x = c % n,
        y = (c / n) | 0;
      const go = (d: number, back: number) => {
        if (!on[d] && this.mask(d) & back) {
          on[d] = true;
          q.push(d);
        }
      };
      if (v & 1 && y > 0) go(c - n, 4);
      if (v & 2 && x < n - 1) go(c + 1, 8);
      if (v & 4 && y < n - 1) go(c + n, 1);
      if (v & 8 && x > 0) go(c - 1, 2);
    }
  }
  fed(l: number) {
    const c = l * this.n + this.n - 1;
    return this.on[c] && !!(this.mask(c) & 2);
  }
  solved() {
    return this.loads.every((l) => this.fed(l));
  }
  start() {
    this.hum = this.loop('hum', { v: 0.02 });
    A.sfx('creak', { v: 0.2, r: 1.4 });
  }
  private tap(c: number) {
    if (this.ended || !this.m[c]) return;
    const had = this.loads.map((l) => this.fed(l)),
      b = had.filter(Boolean).length;
    this.rot[c] = (this.rot[c] + 1) % 4;
    this.a[c] -= this.rot[c] === 0 ? 4 : 0;
    this.moved++;
    A.sfx('switch', { v: 0.5, r: 0.95 + 0.1 * Math.random() });
    this.flow();
    const e = this.loads.filter((l) => this.fed(l)).length;
    this.loads.forEach((l, i) => this.fed(l) !== had[i] && this.o.on?.(this.o.loads[i], !had[i]));
    if (e > b) {
      A.sfx('zap', { v: 0.5 });
      A.sfx('bell', { v: 0.18, r: 1 + e * 0.12 });
    }
    if (this.solved()) {
      A.sfx('powerup', { v: 0.8 });
      this.win(undefined, 1.5);
    }
  }
  step(dt: number) {
    const n = this.n,
      S = this.S,
      i = E.input;
    for (let c = 0; c < n * n; c++) this.a[c] = damp(this.a[c], this.rot[c], 18, dt);
    this.lit = damp(this.lit, this.ended ? 1 : 0, 4, dt);
    this.hum.vol(0.012 + 0.03 * (this.on.filter(Boolean).length / (n * n)) + this.lit * 0.04, 0.1);
    const x = Math.floor((this.cx - this.ox) / S),
      y = Math.floor((this.cy - this.oy) / S),
      inn = x >= 0 && y >= 0 && x < n && y < n;
    this.keyT -= dt;
    const kx = (i.mx > 0.5 ? 1 : i.mx < -0.5 ? -1 : 0) || (i.hit.has('right') ? 1 : i.hit.has('left') ? -1 : 0),
      ky = (i.my > 0.5 ? -1 : i.my < -0.5 ? 1 : 0) || (i.hit.has('down') ? 1 : i.hit.has('up') ? -1 : 0);
    if ((kx || ky) && this.keyT <= 0) {
      this.keyT = 0.2;
      const sx = clamp((this.sel % n) + kx, 0, n - 1),
        sy = clamp(((this.sel / n) | 0) + ky, 0, n - 1);
      this.sel = sy * n + sx;
      this.cx = this.ox + (sx + 0.5) * S;
      this.cy = this.oy + (sy + 0.5) * S;
      A.sfx('ui', { v: 0.4 });
    } else if (!kx && !ky) this.keyT = 0;
    if (inn) this.sel = y * n + x;
    if ((this.click && inn) || (i.hit.has('use') && !i.locked)) this.tap(this.sel);
  }
  /** the first tile on the way from the source that does not lie right yet, or -1 */
  next() {
    const n = this.n,
      q = [this.src * n],
      had = new Set(q);
    for (const c of q) {
      const v = this.m[c],
        x = c % n;
      if (this.mask(c) !== v) return c;
      for (const [bit, d, ok] of [
        [1, c - n, c >= n],
        [2, c + 1, x < n - 1],
        [4, c + n, c < n * n - n],
        [8, c - 1, x > 0],
      ] as const)
        if (v & bit && ok && !had.has(d) && this.m[d] & (bit === 1 ? 4 : bit === 2 ? 8 : bit === 4 ? 1 : 2)) (had.add(d), q.push(d));
    }
    return -1;
  }
  private tile(c: number): [number, number, number] {
    const S = this.S;
    return [this.ox + ((c % this.n) + 0.5) * S, this.oy + (((c / this.n) | 0) + 0.5) * S, S * 0.56];
  }
  piece() {
    const c = this.next();
    return c < 0 ? null : this.tile(c);
  }
  hand(dt: number) {
    const c = this.next();
    this.pause -= dt;
    if (c < 0) return;
    const [x, y] = this.tile(c),
      d = Math.hypot(x - this.cx, y - this.cy),
      k = d > 0 ? Math.min(1, (620 * dt) / d) : 1;
    this.cx += (x - this.cx) * k;
    this.cy += (y - this.cy) * k;
    if (d < 6 && this.pause < 0) {
      this.pause = 0.38;
      this.tap(c);
    }
  }
  auto() {
    this.bot = 1;
    for (let c = 0; c < this.n * this.n; c++)
      if (this.m[c] && this.rot[c] !== 0) {
        this.rot[c] = 0;
      }
    this.flow();
    if (this.solved()) this.win(undefined, 0);
  }
  draw(g: G) {
    const n = this.n,
      S = this.S,
      W = this.W,
      H = this.H,
      ox = this.ox,
      oy = this.oy;
    rr(g, 8, 8, W - 16, H - 16, 14);
    const b = g.createLinearGradient(0, 0, W, H);
    b.addColorStop(0, '#6d7f76');
    b.addColorStop(1, '#475650');
    g.fillStyle = b;
    g.fill();
    g.strokeStyle = 'rgba(230,245,235,.35)';
    g.lineWidth = 2.5;
    g.stroke();
    for (const [x, y] of [
      [30, 30],
      [W - 30, 30],
      [30, H - 30],
      [W - 30, H - 30],
    ])
      screw(g, x, y, 8);
    g.fillStyle = '#f3e9d2';
    g.font = `400 34px ${CAP}`;
    g.textAlign = 'center';
    g.fillText(this.o.title || 'Get the power through', W / 2, 66);
    rr(g, ox - 14, oy - 14, n * S + 28, n * S + 28, 10);
    g.fillStyle = '#1b1f1d';
    g.fill();
    const wire = (y: number, x0: number, x1: number, on: boolean) => {
      g.lineCap = 'butt';
      g.strokeStyle = '#120e0a';
      g.lineWidth = 18;
      g.beginPath();
      g.moveTo(x0, y);
      g.lineTo(x1, y);
      g.stroke();
      g.strokeStyle = on ? '#ffc56a' : '#8a5230';
      g.lineWidth = 11;
      if (on) {
        g.shadowColor = '#ff9a2e';
        g.shadowBlur = 16;
      }
      g.beginPath();
      g.moveTo(x0, y);
      g.lineTo(x1, y);
      g.stroke();
      g.shadowBlur = 0;
    };
    const sy = oy + (this.src + 0.5) * S;
    wire(sy, 76, ox - 2, true);
    g.fillStyle = '#c8402c';
    rr(g, 34, sy - 42, 96, 84, 10);
    g.fill();
    g.fillStyle = '#fff3d6';
    g.font = `800 17px ${OV}`;
    g.fillText(this.o.source || 'Mains', 82, sy - 8);
    g.font = `400 30px ${CAP}`;
    g.fillText('110', 82, sy + 24);
    this.loads.forEach((l, i) => {
      const y = oy + (l + 0.5) * S,
        on = this.fed(l);
      wire(y, ox + n * S + 2, W - 120, on);
      g.fillStyle = on ? '#2f6a4e' : '#2a312e';
      rr(g, W - 172, y - 34, 138, 68, 10);
      g.fill();
      g.fillStyle = on ? '#ffe9b0' : '#94a29a';
      if (on) {
        g.shadowColor = '#ffb454';
        g.shadowBlur = 20;
      }
      g.beginPath();
      g.arc(W - 148, y, 10, 0, TAU);
      g.fill();
      g.shadowBlur = 0;
      g.fillStyle = '#f3e9d2';
      g.font = `700 18px ${OV}`;
      g.textAlign = 'left';
      g.fillText(this.o.loads[i], W - 128, y + 6);
      g.textAlign = 'center';
    });
    for (let c = 0; c < n * n; c++) {
      const x = ox + (c % n) * S,
        y = oy + ((c / n) | 0) * S,
        on = this.on[c];
      rr(g, x + 3, y + 3, S - 6, S - 6, 7);
      const q = g.createLinearGradient(x, y, x, y + S);
      q.addColorStop(0, '#4a3426');
      q.addColorStop(1, '#33241a');
      g.fillStyle = q;
      g.fill();
      if (c === this.sel) {
        g.strokeStyle = '#ffd796';
        g.lineWidth = 3;
        g.stroke();
      }
      const v = this.m[c];
      if (!v) continue;
      g.save();
      g.translate(x + S / 2, y + S / 2);
      g.rotate((this.a[c] * PI) / 2);
      const L = S / 2 - 3;
      for (const [w, col, gl] of [
        [19, '#17100b', 0],
        [12, on ? '#ffc56a' : '#a5643c', on ? 14 : 0],
        [4, on ? '#fff3cf' : '#d9936a', 0],
      ] as [number, string, number][]) {
        g.strokeStyle = g.fillStyle = col;
        g.lineWidth = w * (S / 96);
        g.lineCap = 'round';
        g.shadowColor = '#ff9a2e';
        g.shadowBlur = gl;
        for (let k = 0; k < 4; k++)
          if (v & (1 << k)) {
            g.beginPath();
            g.moveTo(0, 0);
            const a = -PI / 2 + (k * PI) / 2;
            g.lineTo(Math.cos(a) * L, Math.sin(a) * L);
            g.stroke();
          }
      }
      g.shadowBlur = 0;
      g.fillStyle = on ? '#fff3cf' : '#c08058';
      g.beginPath();
      g.arc(0, 0, 8 * (S / 96), 0, TAU);
      g.fill();
      g.restore();
    }
    if (this.lit > 0.01) {
      g.fillStyle = `rgba(255,214,140,${0.16 * this.lit})`;
      rr(g, 8, 8, W - 16, H - 16, 14);
      g.fill();
    }
  }
}
/** RAY. Reel on the slack, let go on the strain. Something heavy pulls back twice, and only letting go helps */
export class Winch extends Mini<void> {
  k = 0;
  T = 0.2;
  over = 0;
  mo!: Loop;
  ph = 0;
  cls = 'low';
  slip = 0;
  private hit = new Set<number>();
  /** seconds for which it is pulling back */
  private yank = 0;
  on = false;
  hints = ['Hold it down while the needle stands in the green.', 'When it pulls back, let go and wait. It gets tired first.'];
  constructor(
    public o: {
      len?: number;
      hard?: number;
      /** what happens at certain points on the way (0 to 1) */
      at?: [number, () => void][];
      /** how much of the way a second of reeling brings in: 0.066 makes about 25 seconds with the two pulls */
      rate?: number;
      /** where it pulls back: the needle goes into the red until you let go */
      pulls?: number[];
    } = {},
  ) {
    super(760, 238);
    this.help = [['use', 'Hold to reel in. Let go before the needle hits red']];
    if (E.input.dev === 'touch') this.help = [['Hold', 'Press and hold the gauge to reel in. Let go before red']];
  }
  start() {
    this.mo = this.loop('winch', { v: 0 });
    if (!this.mo) this.mo = this.loop('engine', { v: 0 });
  }
  pull() {
    const h = this.o.hard ?? 1,
      t = this.t;
    const s = Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1);
    return (s > 0.15 ? smooth(0.15, 0.6, s) : 0) * (0.35 + 0.55 * this.k) * h;
  }
  step(dt: number) {
    const h = (E.input.down.has('use') || this.held) && !this.ended && this.slip <= 0;
    this.on = h;
    this.yank = Math.max(0, this.yank - dt * (h ? 0.4 : 1));
    const y = this.yank > 0 ? 1 : 0,
      p = y ? 0.2 : this.pull();
    this.T = damp(
      this.T,
      clamp(0.16 + (h ? 0.42 : 0) + y * (h ? 0.42 : 0.5) + p * (h ? 0.75 : 0.42) + 0.03 * Math.sin(this.t * 13)),
      h ? 3.4 : 5,
      dt,
    );
    this.slip = Math.max(0, this.slip - dt);
    if (y) {
      E.shake = Math.max(E.shake, 0.18);
      this.k = Math.max(0, this.k - 0.012 * dt);
    } else if (h) {
      const r = (this.o.rate ?? 0.066) * (1 - 0.35 * p);
      this.k = Math.min(1, this.k + r * dt);
      this.ph += dt * 3;
    }
    if (this.T > 0.86) {
      this.over += dt;
      E.shake = Math.max(E.shake, 0.25);
      if (this.over > 0.75) {
        this.over = 0;
        this.yank = 0;
        this.slip = 1.3;
        this.k = Math.max(0, this.k - 0.09);
        this.T = 0.3;
        A.sfx('twang');
        E.shake = 1;
      }
    } else this.over = Math.max(0, this.over - dt);
    this.mo.vol(h ? 0.16 : 0.03, 0.08);
    this.mo.rate(h ? 1.1 - 0.3 * this.T : 0.7);
    (this.o.at || []).forEach(([a, f], i) => {
      if (this.k >= a && !this.hit.has(i)) {
        this.hit.add(i);
        f();
      }
    });
    (this.o.pulls ?? [0.35, 0.68]).forEach((a, i) => {
      if (this.k >= a && !this.hit.has(100 + i)) {
        this.hit.add(100 + i);
        if (!this.bot) this.yank = 1.9;
      }
    });
    if (this.k >= 1) this.win(undefined, 0.6);
  }
  piece(): [number, number, number] {
    return [159, 112, 92];
  }
  hand() {
    this.held = this.yank <= 0 && this.T < (this.held ? 0.8 : 0.6);
  }
  auto() {
    this.bot = 1;
    this.k = Math.min(1, this.k + 0.03);
    E.input.down.add('use');
  }
  draw(g: G) {
    const W = this.W,
      H = this.H;
    rr(g, 6, 8, W - 12, H - 14, 16);
    const b = g.createLinearGradient(0, 0, 0, H);
    b.addColorStop(0, '#2f5a4a');
    b.addColorStop(1, '#193329');
    g.fillStyle = b;
    g.fill();
    g.strokeStyle = '#e0a030';
    g.lineWidth = 3;
    rr(g, 14, 16, W - 28, H - 30, 11);
    g.stroke();
    meter(g, 34, 34, 250, 152, this.T, { label: 'Line tension', red: 0.84, good: [0.3, 0.8] });
    g.fillStyle = '#f3e9d2';
    g.textAlign = 'left';
    g.font = `400 27px ${CAP}`;
    g.fillText('Maki Towing', 312, 66);
    const L = this.o.len ?? 120,
      left = Math.max(0, Math.round(L * (1 - this.k)));
    g.font = `600 17px ${OV}`;
    g.fillStyle = '#c9d8c8';
    g.fillText('Cable still out', 312, 100);
    const s = String(left).padStart(3, '0');
    for (let i = 0; i < 3; i++) {
      rr(g, 312 + i * 42, 112, 38, 54, 5);
      g.fillStyle = '#12100c';
      g.fill();
      g.fillStyle = '#ffe3a0';
      g.font = `700 38px 'Courier Prime',monospace`;
      g.textAlign = 'center';
      g.fillText(s[i], 331 + i * 42, 152);
    }
    g.textAlign = 'left';
    g.fillStyle = '#c9d8c8';
    g.font = `600 17px ${OV}`;
    g.fillText('feet', 446, 148);
    if (this.slip > 0) {
      g.fillStyle = '#ff8a6a';
      g.font = `800 21px ${OV}`;
      g.fillText('Slipping!', 312, 194);
    } else if (this.T > 0.8 || this.yank > 0) {
      g.fillStyle = '#ffb08a';
      g.font = `800 21px ${OV}`;
      g.fillText(this.on ? 'Let go!' : 'Let it pull', 312, 194);
    }
    const x = 610,
      y = 114;
    g.fillStyle = '#12100c';
    g.beginPath();
    g.arc(x, y, 80, 0, TAU);
    g.fill();
    g.strokeStyle = '#8a8474';
    const n = 5 + Math.round(this.k * 8);
    for (let i = 0; i < n; i++) {
      g.lineWidth = 4;
      g.strokeStyle = i % 2 ? '#a8a08a' : '#7c7564';
      g.beginPath();
      g.arc(x, y, 24 + i * 4, 0, TAU);
      g.stroke();
    }
    g.save();
    g.translate(x, y);
    g.rotate(this.ph);
    g.fillStyle = '#e0a030';
    for (let i = 0; i < 4; i++) {
      g.rotate(PI / 2);
      rr(g, -7, 6, 14, 62, 5);
      g.fill();
    }
    g.fillStyle = '#2a241a';
    g.beginPath();
    g.arc(0, 0, 18, 0, TAU);
    g.fill();
    g.restore();
    g.strokeStyle = '#a8a08a';
    g.lineWidth = 5;
    const sag = (1 - this.T) * 26;
    g.beginPath();
    g.moveTo(x + (24 + n * 4) * 0.7, y + (24 + n * 4) * 0.7);
    g.quadraticCurveTo(W - 40, y + 60 + sag, W - 10, y + 50);
    g.stroke();
  }
}
/** WREN. Everything has a note it can't stand. Find it and stay on it. */
export class Hum extends Mini<void> {
  R = 90;
  Rt = 150;
  k = 0;
  me!: Loop;
  it!: Loop;
  on = 0;
  hints = ['Two notes, two rings. They have to meet.', 'It moves. Go with it, and stay there.'];
  constructor(public o: { need?: number; hard?: number; note?: string; col?: string; ring?: number } = {}) {
    super(620, 620);
    this.help = [
      ['W', 'Higher'],
      ['S', 'Lower'],
      ['Mouse', 'Bend the note'],
    ];
    if (E.input.dev === 'touch') this.help = [['Drag', 'Up is higher, down is lower']];
  }
  start() {
    this.me = this.loop('hum', { v: 0.0 });
    this.it = this.loop('carrier', { v: 0.03 });
  }
  step(dt: number) {
    const h = this.o.hard ?? 1,
      t = this.t;
    this.Rt = 165 + 62 * Math.sin(t * 0.42 * h) + 26 * Math.sin(t * 1.07 * h + 2) * h;
    const i = E.input;
    this.R = clamp(this.R + i.my * 150 * dt - this.dy * 0.75, 60, 285);
    const d = Math.abs(this.R - this.Rt),
      ok = d < 19;
    this.on = damp(this.on, ok ? 1 : 0, 8, dt);
    if (!this.ended) {
      this.k = clamp(this.k + (ok ? dt / (this.o.need ?? 5) : -dt * 0.05));
      if (this.k >= 1) this.win(undefined, 0.5);
    }
    this.me.vol(0.09, 0.08);
    this.me.rate(0.62 + this.R / 260);
    this.it.vol(0.02 + 0.05 * this.on, 0.08);
    this.it.rate(0.62 + this.Rt / 260);
    E.shake = Math.max(E.shake, 0.12 * this.on * this.k);
  }
  piece(): [number, number, number] {
    return [310, 310, this.Rt];
  }
  hand(dt: number) {
    this.R = damp(this.R, this.Rt, 3, dt);
  }
  auto() {
    this.bot = 1;
    this.R = this.Rt;
    this.k = Math.min(1, this.k + 0.05);
  }
  draw(g: G) {
    const c = 310,
      t = this.t;
    g.save();
    g.translate(c, c);
    const ring = (R: number, w: number, col: string, amp: number, f: number, sp: number) => {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      for (let i = 0; i <= 160; i++) {
        const a = (i / 160) * TAU,
          q = R + amp * Math.sin(a * f + t * sp);
        g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      }
      g.closePath();
      g.stroke();
    };
    const v = g.createRadialGradient(0, 0, 40, 0, 0, 310);
    v.addColorStop(0, 'rgba(4,10,16,0)');
    v.addColorStop(0.75, 'rgba(4,10,16,.42)');
    v.addColorStop(1, 'rgba(4,10,16,0)');
    g.fillStyle = v;
    g.beginPath();
    g.arc(0, 0, 308, 0, TAU);
    g.fill();
    ring(this.Rt, 38, `rgba(255,180,84,${0.1 + 0.1 * this.on})`, 0, 1, 0);
    ring(this.Rt, 3, 'rgba(255,196,110,.95)', 5, 9, 5);
    g.shadowColor = '#a9d8ff';
    g.shadowBlur = 10 + 26 * this.on;
    ring(this.R, 5 + 3 * this.on, '#d8ecff', lerp(9, 2, this.on), 14, -8);
    g.shadowBlur = 0;
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,255,255,.16)';
    g.lineWidth = 9;
    g.beginPath();
    g.arc(0, 0, 296, 0, TAU);
    g.stroke();
    g.strokeStyle = '#ffb454';
    g.beginPath();
    g.arc(0, 0, 296, -PI / 2, -PI / 2 + TAU * this.k + 0.001);
    g.stroke();
    g.restore();
    g.fillStyle = '#fff3d6';
    g.textAlign = 'center';
    g.font = `600 20px ${OV}`;
    g.shadowColor = '#000';
    g.shadowBlur = 8;
    g.fillText(this.on > 0.5 ? 'Hold it there' : this.R < this.Rt ? 'Higher' : 'Lower', c, 594);
    g.shadowBlur = 0;
  }
}
export interface Page {
  date: string;
  head: string;
  sub?: string;
  body: string;
  hot?: boolean;
  pic?: string;
}
/** ADA. Thirty-five Octobers of the Marrow Current. */
export class Film extends Mini<void> {
  x = 0;
  v = 0;
  got = new Set<number>();
  flash = 0;
  wh!: Loop;
  private last = 0;
  hints = ['Every October somebody is missing. Mark those pages.', 'Go one year at a time, and read the big letters.'];
  constructor(
    public pages: Page[],
    public onFind?: (p: Page, n: number) => void,
  ) {
    super(1000, 660);
    this.cls = 'dimmed';
    this.help = [
      ['A', 'Back in time'],
      ['D', 'Forward'],
      ['use', 'Mark this page'],
    ];
    if (E.input.dev === 'touch') this.help = [['Drag', 'Wind the film. Tap a page to mark it']];
  }
  get hot() {
    return this.pages.filter((p) => p.hot).length;
  }
  start() {
    this.wh = this.loop('fridge', { v: 0.05 });
  }
  step(dt: number) {
    const i = E.input,
      n = this.pages.length;
    const m = i.mx;
    this.v = damp(this.v, m * 3.4 - this.dx * 0.16 * (i.locked ? -0.25 : 1), m || this.dx ? 5 : 3.2, dt);
    const r = Math.round(this.x);
    if (!m && !this.dx && Math.abs(this.v) < 1) this.x = damp(this.x, r, 5, dt);
    this.x = clamp(this.x + this.v * dt, 0, n - 1);
    if (Math.round(this.x) !== this.last) {
      this.last = Math.round(this.x);
      A.sfx('dial', { v: 0.28, r: 0.8 + 0.3 * Math.random() });
    }
    this.flash = Math.max(0, this.flash - dt * 2);
    this.wh.vol(0.03 + 0.05 * clamp(Math.abs(this.v) / 3), 0.1);
    if ((i.hit.has('use') || (this.click && !i.locked)) && !this.ended && Math.abs(this.x - r) < 0.3) {
      const p = this.pages[r];
      if (p.hot && !this.got.has(r)) {
        this.got.add(r);
        this.flash = 1;
        A.sfx('button');
        A.sfx('type', { v: 0.4 });
        this.onFind?.(p, this.got.size);
        if (this.got.size >= this.hot) this.win(undefined, 2.2);
      } else A.sfx('switch', { v: 0.3, r: 0.7 });
    }
  }
  /** the nearest page that is still to be marked, or -1 */
  private next() {
    let b = -1;
    this.pages.forEach((p, i) => {
      if (p.hot && !this.got.has(i) && (b < 0 || Math.abs(i - this.x) < Math.abs(b - this.x))) b = i;
    });
    return b;
  }
  piece(): [number, number, number] | null {
    const k = this.next();
    if (k < 0) return null;
    return Math.abs(k - this.x) < 0.5 ? [this.W / 2 - 30, 190, 150] : [k < this.x ? 76 : this.W - 76, this.H / 2, 48];
  }
  hand(dt: number) {
    const k = this.next();
    if (k < 0) return;
    const d = k - this.x;
    if (Math.abs(d) > 0.05) {
      if (Math.abs(d) > 0.25) this.v = Math.sign(d) * clamp(Math.abs(d) * 3, 1.05, 2.2);
      this.pause = 1.1;
    } else if ((this.pause -= dt) < 0) E.input.hit.add('use');
  }
  auto() {
    this.bot = 1;
    const k = this.pages.findIndex((p, i) => p.hot && !this.got.has(i));
    if (k < 0) return;
    this.x = k;
    this.v = 0;
    E.input.hit.add('use');
  }
  draw(g: G) {
    const W = this.W,
      H = this.H;
    rr(g, 6, 6, W - 12, H - 12, 22);
    g.fillStyle = '#2f3a36';
    g.fill();
    rr(g, 34, 30, W - 68, H - 96, 12);
    g.save();
    g.clip();
    g.fillStyle = '#d9cfae';
    g.fillRect(0, 0, W, H);
    const fw = 760;
    for (let i = Math.max(0, Math.floor(this.x - 1)); i <= Math.min(this.pages.length - 1, Math.ceil(this.x + 1)); i++)
      this.page(g, this.pages[i], W / 2 + (i - this.x) * fw - 350, 44, 700, i);
    const bl = clamp(Math.abs(this.v) / 3.2);
    if (bl > 0.1) {
      g.fillStyle = `rgba(217,207,174,${bl * 0.5})`;
      g.fillRect(0, 0, W, H);
    }
    const r = rng(((this.t * 11) | 0) + 9);
    g.strokeStyle = 'rgba(40,30,10,.28)';
    g.lineWidth = 1;
    for (let k = 0; k < 4; k++) {
      const y = r() * H;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y + r.s() * 4);
      g.stroke();
    }
    for (let k = 0; k < 26; k++) {
      g.fillStyle = `rgba(30,20,8,${r() * 0.4})`;
      g.fillRect(r() * W, r() * H, r.r(1, 3), r.r(1, 3));
    }
    const v = g.createRadialGradient(W / 2, H * 0.45, 120, W / 2, H * 0.45, 640);
    v.addColorStop(0, 'rgba(255,244,200,.12)');
    v.addColorStop(0.6, 'rgba(60,40,10,.12)');
    v.addColorStop(1, 'rgba(20,12,2,.82)');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
    if (this.flash > 0) {
      g.fillStyle = `rgba(255,255,240,${this.flash * 0.7})`;
      g.fillRect(0, 0, W, H);
    }
    g.restore();
    g.fillStyle = '#efe2c4';
    g.font = `600 19px ${OV}`;
    g.textAlign = 'left';
    g.fillText('Marrow Current, 1951 to 1986', 44, H - 28);
    g.textAlign = 'right';
    g.fillText(`Marked ${this.got.size} of ${this.hot}`, W - 44, H - 28);
    const n = this.pages.length;
    g.fillStyle = 'rgba(239,226,196,.25)';
    g.fillRect(320, H - 38, 440, 4);
    for (let i = 0; i < n; i++)
      if (this.got.has(i)) {
        g.fillStyle = '#ffb454';
        g.beginPath();
        g.arc(320 + (440 * i) / (n - 1), H - 36, 6, 0, TAU);
        g.fill();
      }
    g.fillStyle = '#fff3d6';
    g.fillRect(318 + (440 * this.x) / (n - 1), H - 46, 4, 20);
  }
  private page(g: G, p: Page, x: number, y: number, w: number, i: number) {
    const r = rng(i * 77 + 5);
    g.save();
    g.translate(x, y);
    g.fillStyle = '#ece2c6';
    g.fillRect(0, 0, w, 640);
    g.fillStyle = '#1d1810';
    g.textAlign = 'left';
    g.font = `400 42px ${CAP}`;
    g.fillText('Marrow Current', 22, 50);
    g.textAlign = 'right';
    g.font = `600 17px ${OV}`;
    g.fillText(p.date, w - 22, 46);
    g.fillRect(22, 62, w - 44, 3);
    g.fillRect(22, 68, w - 44, 1);
    g.textAlign = 'left';
    let fs = 54;
    g.font = `400 ${fs}px ${CAP}`;
    const wrap = (t: string, mw: number) => {
      const o: string[] = [];
      let l = '';
      for (const q of t.split(' ')) {
        const n = l ? l + ' ' + q : q;
        if (g.measureText(n).width > mw && l) {
          o.push(l);
          l = q;
        } else l = n;
      }
      o.push(l);
      return o;
    };
    let ls = wrap(p.head, w - 44);
    while (ls.length > 2 && fs > 30) {
      fs -= 4;
      g.font = `400 ${fs}px ${CAP}`;
      ls = wrap(p.head, w - 44);
    }
    let yy = 72 + fs;
    for (const l of ls) {
      g.fillText(l, 22, yy);
      yy += fs * 1.02;
    }
    if (p.sub) {
      g.font = `600 20px ${OV}`;
      g.fillText(p.sub, 22, yy);
      yy += 26;
    }
    yy += 4;
    g.font = `400 18.5px Georgia,serif`;
    const bl = wrap(p.body, p.pic ? w * 0.5 : w - 44);
    let by = yy + 12;
    for (const l of bl) {
      g.fillText(l, 22, by);
      by += 25;
    }
    if (p.pic) {
      g.fillStyle = '#4a4232';
      g.fillRect(w * 0.58, yy - 4, w * 0.42 - 22, 176);
      g.fillStyle = '#8d8266';
      for (let k = 0; k < 9; k++) g.fillRect(w * 0.58 + 6, yy + 4 + k * 19, w * 0.42 - 34, 8);
      g.fillStyle = '#2a2418';
      if (p.pic === 'face') {
        g.beginPath();
        g.arc(w * 0.77, yy + 74, 42, 0, TAU);
        g.fill();
        g.fillRect(w * 0.77 - 60, yy + 116, 120, 56);
        g.fillStyle = '#cbbf9c';
        g.beginPath();
        g.arc(w * 0.77, yy + 80, 29, 0, TAU);
        g.fill();
      } else if (p.pic === 'dam') {
        g.beginPath();
        g.moveTo(w * 0.6, yy + 40);
        g.lineTo(w * 0.96, yy + 40);
        g.lineTo(w * 0.9, yy + 164);
        g.lineTo(w * 0.66, yy + 164);
        g.fill();
      } else {
        g.beginPath();
        g.moveTo(w * 0.62, yy + 164);
        g.lineTo(w * 0.62, yy + 90);
        g.lineTo(w * 0.77, yy + 40);
        g.lineTo(w * 0.93, yy + 90);
        g.lineTo(w * 0.93, yy + 164);
        g.fill();
        g.fillStyle = '#efe2b0';
        g.fillRect(w * 0.75, yy + 112, 26, 26);
      }
    }
    by = Math.max(by, p.pic ? yy + 190 : by) + 10;
    g.fillStyle = 'rgba(40,32,18,.5)';
    for (let c = 0; c < 4; c++)
      for (let k = 0; k < 14; k++) {
        const q = by + k * 13;
        if (q > 610) break;
        g.fillRect(22 + c * ((w - 44) / 4), q, ((w - 44) / 4 - 16) * (k % 6 === 5 ? r.r(0.3, 0.8) : 1), 5);
      }
    if (this.got.has(i)) {
      g.strokeStyle = '#c8321e';
      g.lineWidth = 6;
      g.beginPath();
      g.ellipse(w * 0.45, 72 + fs * 0.9, w * 0.42, fs * 1.1, -0.02, 0.2, TAU + 0.5);
      g.stroke();
    }
    g.restore();
  }
}
/** WREN. Pull on the swing, not against it. */
export class Toll extends Mini<void> {
  a = 0.2;
  ph = 0;
  n = 0;
  cls = 'low';
  flash = 0;
  bad = 0;
  private armed = true;
  hints = ['Pull while the handle comes down, not while it goes up.', 'Let it go through the light once, and count. Then pull with it.'];
  constructor(public o: { need: number; onPull?: (n: number, good: boolean) => void; rate?: number; w?: any; quiet?: boolean }) {
    super(620, 214);
    this.help = [['use', 'Pull when the handle comes down into the light']];
    if (E.input.dev === 'touch') this.help = [['Tap', 'Pull when the handle comes down into the light']];
  }
  get per() {
    return this.o.rate ?? 2.3;
  }
  get pos() {
    return Math.sin(this.ph);
  }
  step(dt: number) {
    this.ph += (dt * TAU) / this.per;
    const s = this.pos,
      v = Math.cos(this.ph);
    this.flash = Math.max(0, this.flash - dt * 1.8);
    this.bad = Math.max(0, this.bad - dt * 1.6);
    if (s > 0.6) this.armed = true;
    const W = this.o.w;
    if (W) {
      W.obj.bellDrive = true;
      W.obj.bellA = damp(W.obj.bellA, this.a * 0.85 * Math.sin(this.ph - 0.5), 12, dt);
      if (W.obj.ropeY) W.obj.ropeY(s * this.a);
    }
    if ((E.input.hit.has('use') || (this.click && !E.input.locked)) && !this.ended && this.armed) {
      this.armed = false;
      const ok = v < 0 && s < 0.52 && s > -0.62;
      if (ok) {
        this.n++;
        this.a = Math.min(1, this.a + 0.8 / this.o.need + 0.08);
        this.flash = 1;
      } else {
        this.a = Math.max(0.15, this.a - 0.12);
        this.bad = 1;
      }
      this.o.onPull?.(this.n, ok);
      if (this.n >= this.o.need) this.win(undefined, 1.4);
    }
  }
  piece(): [number, number, number] {
    return [this.W / 2, 104, 50];
  }
  hand() {
    if (Math.cos(this.ph) < 0 && this.pos < 0.3 && this.pos > -0.3) E.input.hit.add('use');
  }
  auto() {
    this.bot = 1;
    const s = this.pos,
      v = Math.cos(this.ph);
    if (v < 0 && s < 0.4 && s > -0.5) E.input.hit.add('use');
  }
  draw(g: G) {
    const W = this.W,
      c = W / 2,
      y0 = 26,
      h = 150;
    g.save();
    rr(g, c - 74, 8, 148, h + 40, 74);
    g.fillStyle = 'rgba(8,14,18,.72)';
    g.fill();
    const za = y0 + h * (0.5 - 0.52 * 0.46),
      zb = y0 + h * (0.5 + 0.62 * 0.46);
    const f = g.createLinearGradient(0, za, 0, zb);
    f.addColorStop(0, 'rgba(255,180,84,0)');
    f.addColorStop(0.5, `rgba(255,190,96,${0.6 + 0.4 * this.flash})`);
    f.addColorStop(1, 'rgba(255,180,84,0)');
    g.fillStyle = f;
    rr(g, c - 60, za, 120, zb - za, 14);
    g.fill();
    g.strokeStyle = '#d8c49a';
    g.lineWidth = 7;
    const y = y0 + h * (0.5 - this.pos * 0.46);
    g.beginPath();
    g.moveTo(c, 10);
    g.lineTo(c, y);
    g.stroke();
    g.fillStyle = this.bad > 0 ? '#c8402c' : '#b8402c';
    rr(g, c - 13, y - 26, 26, 52, 12);
    g.fill();
    g.strokeStyle = '#ffe3a0';
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = '#e8d8b0';
    g.beginPath();
    g.arc(c, y + 32, 10, 0, TAU);
    g.fill();
    g.restore();
    if (!this.o.quiet) {
      const n = this.o.need,
        sp = Math.min(30, 230 / n);
      g.save();
      for (let i = 0; i < n; i++) {
        const x = c + 108 + i * sp;
        g.fillStyle = i < this.n ? '#ffc56a' : 'rgba(255,255,255,.22)';
        if (i < this.n) {
          g.shadowColor = '#ff9a2e';
          g.shadowBlur = 12;
        }
        g.beginPath();
        g.arc(x, 108, 7, 0, TAU);
        g.fill();
        g.shadowBlur = 0;
      }
      g.restore();
    }
    g.fillStyle = '#fff3d6';
    g.font = `600 21px ${OV}`;
    g.textAlign = 'right';
    g.shadowColor = '#000';
    g.shadowBlur = 8;
    g.fillText(this.bad > 0 ? 'Against the swing' : this.flash > 0 ? 'Yes' : this.pos > 0.3 ? 'Wait for it' : '', c - 96, 114);
    g.shadowBlur = 0;
  }
}
/** VIC. Hold the key down and talk until the town listens. */
export class Hold extends Mini<void> {
  k = 0;
  cls = 'low';
  on = false;
  hints = ['Keep it down until the bar is full.'];
  constructor(public o: { label: string; need: number; onK?: (k: number) => void; meter?: string }) {
    super(620, 176);
    this.help = [['use', 'Hold']];
    if (E.input.dev === 'touch') this.help = [['Hold', 'Keep a finger on the panel']];
  }
  step(dt: number) {
    this.on = (E.input.down.has('use') || this.held) && !this.ended;
    if (this.on) this.k = Math.min(1, this.k + dt / this.o.need);
    else this.k = Math.max(0, this.k - dt * 0.04);
    this.o.onK?.(this.k);
    if (this.k >= 1) this.win(undefined, 0.8);
  }
  hand() {
    this.held = true;
  }
  auto() {
    this.bot = 1;
    this.k = Math.min(1, this.k + 0.04);
    E.input.down.add('use');
  }
  draw(g: G) {
    const W = this.W,
      H = this.H;
    rr(g, 6, 8, W - 12, H - 14, 14);
    const b = g.createLinearGradient(0, 0, 0, H);
    b.addColorStop(0, '#3d3a44');
    b.addColorStop(1, '#25232b');
    g.fillStyle = b;
    g.fill();
    meter(g, 28, 26, 200, 122, (this.on ? 0.55 + 0.2 * Math.sin(this.t * 7) * Math.sin(this.t * 3.1) : 0.04) + 0.02 * Math.sin(this.t * 30), {
      label: this.o.meter || 'Modulation',
      red: 0.86,
    });
    g.fillStyle = '#f3e9d2';
    g.textAlign = 'left';
    g.font = `400 28px ${CAP}`;
    g.fillText(this.o.label, 252, 70);
    rr(g, 252, 96, 330, 22, 11);
    g.fillStyle = 'rgba(0,0,0,.5)';
    g.fill();
    if (this.k > 0.01) {
      rr(g, 256, 100, 322 * this.k, 14, 7);
      g.fillStyle = '#ffb454';
      g.shadowColor = '#ff9a2e';
      g.shadowBlur = 14;
      g.fill();
      g.shadowBlur = 0;
    }
  }
}
export interface Spot {
  x: number;
  y: number;
  r: number;
  f?: () => void;
}
/** TOBY. Rub the crayon over the paper and what you remember comes through. */
export class Crayon extends Mini<void> {
  art = document.createElement('canvas');
  mask = document.createElement('canvas');
  tmp = document.createElement('canvas');
  k: number[];
  got: boolean[];
  private lx = -1;
  private ly = -1;
  private sc!: Loop;
  private sp = 0;
  private bt = 0;
  hints = ['Rub where the paper is still empty.', 'Short strokes, close together, until something comes through.'];
  hue = ['#2f6a9a', '#7a4a2a', '#3f7a4a', '#c8502f', '#d9a02a', '#4a3a6a'];
  constructor(
    public spots: Spot[],
    paintArt: (g: G, W: number, H: number) => void,
  ) {
    super(780, 560);
    this.k = spots.map(() => 0);
    this.got = spots.map(() => false);
    this.help = [['Mouse', 'Rub the crayon over the paper']];
    if (E.input.dev === 'touch') this.help = [['Drag', 'Rub the crayon over the paper']];
    for (const c of [this.art, this.mask, this.tmp]) {
      c.width = 780;
      c.height = 560;
    }
    paintArt(this.art.getContext('2d')!, 780, 560);
  }
  start() {
    this.sc = this.loop('static', { v: 0 });
  }
  step(dt: number) {
    const x = this.cx,
      y = this.cy;
    if (this.lx < 0) {
      this.lx = x;
      this.ly = y;
    }
    const L = Math.hypot(x - this.lx, y - this.ly);
    this.sp = damp(this.sp, Math.min(1, L / Math.max(dt, 1e-3) / 900), 12, dt);
    this.sc.vol(0.035 * this.sp, 0.05);
    this.sc.rate(1.5 + this.sp);
    if (L > 1.2 && !this.ended) {
      const m = this.mask.getContext('2d')!;
      m.lineCap = 'round';
      const n = Math.hypot(x - this.lx, y - this.ly) || 1,
        nx = -(y - this.ly) / n,
        ny = (x - this.lx) / n;
      for (let i = 0; i < 9; i++) {
        const o = (Math.random() - 0.5) * 74,
          q = 2 + Math.random() * 7;
        m.strokeStyle = `rgba(0,0,0,${0.16 + Math.random() * 0.5})`;
        m.lineWidth = q;
        m.beginPath();
        m.moveTo(this.lx + nx * o, this.ly + ny * o);
        m.lineTo(x + nx * (o + 3), y + ny * (o + 3));
        m.stroke();
      }
      this.spots.forEach((s, i) => {
        if (this.got[i] || Math.hypot(x - s.x, y - s.y) > s.r) return;
        this.k[i] += L;
        if (this.k[i] > s.r * 3.4) {
          this.got[i] = true;
          m.fillStyle = 'rgba(0,0,0,.9)';
          const g = m.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 1.25);
          g.addColorStop(0, 'rgba(0,0,0,.95)');
          g.addColorStop(0.7, 'rgba(0,0,0,.8)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          m.fillStyle = g;
          m.fillRect(s.x - s.r * 1.3, s.y - s.r * 1.3, s.r * 2.6, s.r * 2.6);
          A.sfx('uiok', { v: 0.7 });
          s.f?.();
        }
      });
      this.lx = x;
      this.ly = y;
      if (this.got.every(Boolean)) this.win(undefined, 2.2);
    }
  }
  piece(): [number, number, number] | null {
    const s = this.spots[this.got.indexOf(false)];
    return s ? [s.x, s.y, s.r] : null;
  }
  hand(dt: number) {
    const s = this.spots[this.got.indexOf(false)];
    if (!s) return;
    this.bt += dt;
    const x = s.x + Math.sin(this.bt * 6) * s.r * 0.75,
      y = s.y + Math.sin(this.bt * 1.7) * s.r * 0.6,
      d = Math.hypot(x - this.cx, y - this.cy),
      k = d > 0 ? Math.min(1, (640 * dt) / d) : 1;
    this.cx += (x - this.cx) * k;
    this.cy += (y - this.cy) * k;
  }
  auto() {
    this.bot = 1;
    const i = this.got.indexOf(false);
    if (i < 0) return;
    const s = this.spots[i];
    this.bt += 1;
    this.cx = s.x + Math.sin(this.bt * 1.9) * s.r * 0.6;
    this.cy = s.y + Math.cos(this.bt * 1.3) * s.r * 0.6;
  }
  draw(g: G) {
    const W = this.W,
      H = this.H;
    g.save();
    g.shadowColor = 'rgba(0,0,0,.55)';
    g.shadowBlur = 22;
    g.shadowOffsetY = 8;
    g.fillStyle = '#f1e8d0';
    g.beginPath();
    g.moveTo(10, 14);
    g.lineTo(W - 12, 8);
    g.lineTo(W - 8, H - 14);
    g.lineTo(14, H - 8);
    g.closePath();
    g.fill();
    g.restore();
    g.save();
    g.globalAlpha = 0.35;
    g.strokeStyle = '#9fb8cc';
    g.lineWidth = 1;
    for (let y = 58; y < H - 20; y += 26) {
      g.beginPath();
      g.moveTo(16, y);
      g.lineTo(W - 14, y - 2);
      g.stroke();
    }
    g.strokeStyle = '#d88a80';
    g.beginPath();
    g.moveTo(74, 16);
    g.lineTo(78, H - 14);
    g.stroke();
    g.restore();
    const t = this.tmp.getContext('2d')!;
    t.globalCompositeOperation = 'source-over';
    t.clearRect(0, 0, W, H);
    t.drawImage(this.art, 0, 0);
    t.globalCompositeOperation = 'destination-in';
    t.drawImage(this.mask, 0, 0);
    g.drawImage(this.tmp, 0, 0);
    const n = this.got.filter(Boolean).length,
      x = this.cx,
      y = this.cy;
    if (this.ended) return;
    g.save();
    g.translate(x, y);
    g.rotate(0.62);
    g.shadowColor = 'rgba(0,0,0,.4)';
    g.shadowBlur = 8;
    g.shadowOffsetX = 5;
    const c = this.hue[n % this.hue.length];
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(9, -20);
    g.lineTo(-9, -20);
    g.closePath();
    g.fill();
    g.fillRect(-11, -96, 22, 77);
    g.shadowBlur = 0;
    g.shadowOffsetX = 0;
    g.fillStyle = 'rgba(255,248,225,.85)';
    g.fillRect(-11, -84, 22, 54);
    g.fillStyle = c;
    g.fillRect(-11, -80, 22, 4);
    g.fillRect(-11, -38, 22, 4);
    g.restore();
  }
}
/** Old Marrow, by Toby Maki, aged nine */
export function tobyMap(g: G, W: number, H: number) {
  const r = (() => {
      let s = 7;
      return () => (s = (s * 16807) % 2147483647) / 2147483647;
    })(),
    J = (a: number) => (r() - 0.5) * a;
  const line = (p: number[][], c: string, w: number, n = 3) => {
    g.strokeStyle = c;
    g.lineJoin = g.lineCap = 'round';
    for (let k = 0; k < n; k++) {
      g.lineWidth = w * (0.6 + r() * 0.6);
      g.globalAlpha = 0.55 + r() * 0.35;
      g.beginPath();
      p.forEach(([x, y], i) => (i ? g.lineTo(x + J(4), y + J(4)) : g.moveTo(x + J(4), y + J(4))));
      g.stroke();
    }
    g.globalAlpha = 1;
  };
  const fill = (x: number, y: number, w: number, h: number, c: string, a = 0.6, d = 7) => {
    g.strokeStyle = c;
    g.lineCap = 'round';
    for (let q = -h; q < w; q += d) {
      g.lineWidth = 3 + r() * 4;
      g.globalAlpha = a * (0.6 + r() * 0.5);
      g.beginPath();
      const x0 = Math.max(0, q),
        y0 = Math.max(0, -q),
        x1 = Math.min(w, q + h),
        y1 = Math.min(h, w - q);
      g.moveTo(x + x0 + J(3), y + y0 + J(3));
      g.lineTo(x + x1 + J(3), y + y1 + J(3));
      g.stroke();
    }
    g.globalAlpha = 1;
  };
  const say = (t: string, x: number, y: number, s: number, c = '#2a2622', a = 0) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.font = `400 ${s}px ${PM}`;
    g.textAlign = 'center';
    g.fillStyle = c;
    g.fillText(t, 0, 0);
    g.restore();
  };
  fill(30, 26, W - 60, 60, '#3a78b0', 0.5, 9);
  for (let i = 0; i < 3; i++)
    line(
      Array.from({ length: 24 }, (_, k) => [34 + k * 31, 84 + i * 9 + 7 * Math.sin(k * 1.3 + i)]),
      '#2f6a9a',
      5,
      2,
    );
  say('lake (up)', 152, 62, 24, '#1f3f5c', -0.02);
  fill(366, 108, 56, 330, '#7a5a3a', 0.4, 10);
  line(
    [
      [362, 104],
      [372, 260],
      [362, 440],
    ],
    '#5a3c22',
    6,
  );
  line(
    [
      [424, 104],
      [418, 260],
      [428, 440],
    ],
    '#5a3c22',
    6,
  );
  for (let y = 130; y < 420; y += 42)
    line(
      [
        [394, y],
        [394, y + 18],
      ],
      '#d9a02a',
      5,
      2,
    );
  const hs = (x: number, y: number, w: number, h: number, c: string) => {
    fill(x, y, w, h, c, 0.55);
    line(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
        [x, y],
      ],
      '#2a2622',
      4,
    );
    line(
      [
        [x - 8, y],
        [x + w / 2, y - h * 0.62],
        [x + w + 8, y],
      ],
      '#8c2f24',
      7,
    );
    line(
      [
        [x + w * 0.42, y + h],
        [x + w * 0.42, y + h * 0.5],
        [x + w * 0.62, y + h * 0.5],
        [x + w * 0.62, y + h],
      ],
      '#2a2622',
      4,
    );
  };
  hs(150, 190, 108, 74, '#3f7a4a');
  say('phone. and pie', 206, 292, 22, '#2a2622', -0.03);
  hs(520, 196, 128, 76, '#c8502f');
  say('school', 586, 300, 24, '#2a2622', 0.03);
  say('1. 2. 3. 4.', 586, 246, 17, '#fff4da');
  {
    const x = 330,
      y = 430;
    fill(x, y, 128, 92, '#4a3a6a', 0.5);
    line(
      [
        [x, y],
        [x + 128, y],
        [x + 128, y + 92],
        [x, y + 92],
        [x, y],
      ],
      '#2a2622',
      5,
    );
    line(
      [
        [x + 34, y],
        [x + 34, y - 46],
        [x + 64, y - 84],
        [x + 94, y - 46],
        [x + 94, y],
      ],
      '#2a2622',
      6,
    );
    g.fillStyle = '#d9a02a';
    g.beginPath();
    g.arc(x + 64, y - 34, 15, PI, 0);
    g.lineTo(x + 86, y - 20);
    g.lineTo(x + 42, y - 20);
    g.fill();
    say('CHURCH', x + 64, y + 60, 25, '#2a2622');
  }
  const man = (x: number, y: number, s: number, c: string, h?: string) => {
    line(
      [
        [x, y + 14 * s],
        [x, y + 44 * s],
        [x - 9 * s, y + 70 * s],
      ],
      c,
      4 * s,
      2,
    );
    line(
      [
        [x, y + 44 * s],
        [x + 9 * s, y + 70 * s],
      ],
      c,
      4 * s,
      2,
    );
    line(
      [
        [x - 13 * s, y + 38 * s],
        [x, y + 22 * s],
        [x + 13 * s, y + 38 * s],
      ],
      c,
      4 * s,
      2,
    );
    g.strokeStyle = c;
    g.lineWidth = 3.4 * s;
    g.beginPath();
    g.arc(x, y, 13 * s, 0, TAU);
    g.stroke();
    g.fillStyle = c;
    g.beginPath();
    g.arc(x - 5 * s, y - 1, 2 * s, 0, TAU);
    g.arc(x + 5 * s, y - 1, 2 * s, 0, TAU);
    g.fill();
    if (h)
      line(
        [
          [x - 14 * s, y + 8 * s],
          [x - 13 * s, y - 9 * s],
          [x, y - 16 * s],
          [x + 13 * s, y - 9 * s],
          [x + 14 * s, y + 8 * s],
        ],
        h,
        6 * s,
        3,
      );
  };
  for (let i = 0; i < 12; i++) man(500 + (i % 6) * 40 + J(12), 380 + Math.floor(i / 6) * 74 + J(10), 0.72, '#7a8288');
  say("they don't breathe", 610, 526, 22, '#5a6268', 0.02);
  man(205, 392, 1.25, '#e8e0d0', '#d9a02a');
  man(205, 392, 1.2, '#b8923a', '#d9a02a');
  say('MOM', 205, 516, 34, '#c8502f', -0.04);
  line(
    [
      [205 - 62, 384],
      [205 - 34, 400],
    ],
    '#d9a02a',
    4,
  );
  line(
    [
      [205 + 62, 384],
      [205 + 34, 400],
    ],
    '#d9a02a',
    4,
  );
  {
    const x = 706,
      y = 150;
    line(
      [
        [x, y + 160],
        [x + 2, y + 60],
        [x - 8, y + 6],
        [x - 30, y - 8],
      ],
      '#17130f',
      8,
      4,
    );
    fill(x - 24, y + 48, 48, 96, '#17130f', 0.9, 5);
    g.fillStyle = '#e8b43a';
    g.beginPath();
    g.arc(x - 32, y + 4, 13, 0, TAU);
    g.fill();
    for (let i = 0; i < 7; i++)
      line(
        [
          [x - 40 + J(20), y - 10],
          [x + 24 + J(20), y + 170],
        ],
        '#17130f',
        6,
        1,
      );
    say('NO', x - 4, y + 200, 28, '#c8402c', 0.08);
  }
}
