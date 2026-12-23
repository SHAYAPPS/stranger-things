// Number 8, `hour-nobody-counts`. The clock on the kitchen stove, the night the clocks go back. Push the knob in and turn the hand back one hour.
// It takes ten seconds. The room gets quieter with every minute, and when the hour is given back, everything holds still for a moment.
import { A, BELLS } from '../../core/audio';
import { E } from '../../core/engine';
import { clamp, damp, lerp, noise2, rng, smooth, PI, TAU } from '../../core/util';
import {
  bake,
  Bench,
  brushed,
  buzz,
  CAP,
  CP,
  Drone,
  glowAt,
  grad,
  grain,
  HANDS,
  hz,
  line,
  moth,
  OV,
  Pic,
  PM,
  put,
  rr,
  screwHead,
  sheet,
  snd,
  Spring,
  tape,
  through,
  tone,
  upright,
  type G,
  type HandLook,
  type P2,
} from './workbench';
export interface ClockOut {
  /** one hour back, or eleven hours forward, which comes to the same */
  way: 'back' | 'round';
  secs: number;
  /** how far he went past it before he found it, in minutes */
  past: number;
}
export interface ClockOpts {
  /** what it says when we look at it */
  from?: [number, number];
  /** minutes to turn it by */
  by?: number;
  /** whose hand */
  who?: string | HandLook;
  /** what is stuck to the stove: a strip of tape in her handwriting, and a scrap of the newspaper */
  note?: string;
  news?: [string, string];
  /** how long the world stands still, in seconds */
  still?: number;
  /** the knob goes in */
  onPush?: () => void;
  /** every step of the way: 0 at the start, 1 when the hour is back */
  onTurn?: (k: number) => void;
  /** he is turning it the wrong way (once) */
  onForward?: () => void;
  /** the hour is there and nothing moves */
  onStill?: () => void;
  /** and it goes on */
  onTick?: () => void;
}
const WIDE = { W: 1000, H: 640, c: [500, 318], R: 188, knob: [690, 480], from: [1010, 830], news: [180, 176], tape: [838, 176] },
  TALL = { W: 480, H: 760, c: [240, 382], R: 168, knob: [392, 566], from: [560, 930], news: [138, 112], tape: [364, 84] };
type Phase = 'look' | 'turn' | 'land' | 'still' | 'back' | 'on';
export class StoveClock extends Bench<ClockOut> {
  cls = 'dimmed';
  L = upright() ? TALL : WIDE;
  /** minutes the hand has been moved: -60 is what we want */
  off = 0;
  phase: Phase = 'look';
  private pt = 0;
  private vel = 0;
  private in_ = new Spring(0, 420, 24);
  private pushed = false;
  private idle = 0;
  private past = 0;
  private fwd = false;
  private stick_ = 0;
  private sec = 21;
  private life = 0;
  private bells = 0;
  private hum!: Drone;
  private room!: Drone;
  private tok = 0;
  private kick = 0;
  private dim = 0.6;
  private pic!: Pic;
  private face!: Pic;
  private h: HandLook;
  constructor(public o: ClockOpts = {}) {
    super([WIDE.W, WIDE.H], [TALL.W, TALL.H]);
    const w = o.who ?? { ...HANDS.ray, c: '#d6a07c', glove: false };
    this.h = typeof w === 'string' ? HANDS[w] || HANDS.ray : w;
    this.warp = 2;
  }
  private get by() {
    return this.o.by ?? -60;
  }
  /** how much of the hour is back, 0..1 */
  get k() {
    return clamp(this.off / this.by);
  }
  begin() {
    /* the motor in the clock, and the kitchen around it */
    this.hum = this.drone([
      { f: 60, v: 0.12 },
      { f: 120, w: 'triangle', v: 0.05 },
      { n: 'white', f: 5200, q: 5, v: 0.05, lfo: [30, 0.6] },
    ]);
    this.room = this.drone(
      [
        { f: 59.4, v: 0.16 },
        { f: 118.6, v: 0.07, lfo: [0.4, 0.3] },
        { n: 'brown', f: 220, q: 0.5, v: 0.3 },
      ],
      0.1,
    );
    this.paint();
  }
  stop() {
    const p = this.cv.parentElement;
    if (p) p.style.background = '';
    super.stop();
  }
  private set(p: Phase) {
    this.phase = p;
    this.pt = 0;
  }
  robot() {
    if (this.t > 0.7 && (this.phase === 'look' || this.phase === 'turn')) this.ax = -1;
  }
  play(dt: number) {
    const ph = this.phase,
      L = this.L;
    this.pt += dt;
    const live = ph === 'look' || ph === 'turn',
      key = Math.abs(this.ax) > 0.25 ? Math.sign(this.ax) * Math.min(1, Math.abs(this.ax)) : 0,
      press = live && (this.hold || key !== 0);
    if (press !== this.pushed && live) {
      this.pushed = press;
      snd((d, t) => {
        A.nz(d, t, 0.018, 0.4, { f: press ? 1700 : 2500, q: 2 });
        A.osc(d, t, press ? 210 : 280, 0.05, 0.4, { to: press ? 120 : 200 });
      });
      buzz(14, 0.3);
      if (press && ph === 'look') {
        this.set('turn');
        this.o.onPush?.();
      }
    }
    this.in_.to(this.pushed || ph === 'land' || ph === 'still' ? 1 : 0, dt);
    /* turning: with the pointer round the clock or round the knob, with the stick, or with left and right */
    let want = 0;
    if (press) {
      const kn = L.knob as P2,
        c = L.c as P2,
        round = Math.hypot(this.cx - kn[0], this.cy - kn[1]) < 92 ? kn : c;
      if (this.hold && !this.keys) want = (this.spin(round[0], round[1]) / TAU) * 60;
      const tw = this.twirl();
      if (tw) want = (tw / TAU) * 60;
      else if (key) want = key * lerp(9, 25, smooth(0, 0.7, this.idle)) * dt;
      else if (this.hold && this.keys) want = Math.sign(this.by) * 15 * dt;
      this.idle += dt;
    } else this.idle = 0;
    if (live) {
      /* the nearer the hour, the heavier it goes */
      const near = 1 - smooth(0, 12, Math.abs(this.off - this.by)),
        max = lerp(27, 9, near) * dt;
      let d = clamp(want, -max, max);
      /* and there it catches */
      const at = this.there(this.off);
      if (at) {
        this.stick_ += Math.abs(want);
        if (this.stick_ < 7) d = clamp(this.target() - this.off, -6 * dt, 6 * dt);
      } else this.stick_ = 0;
      const o0 = this.off;
      this.off += d;
      this.vel = damp(this.vel, d / dt, 12, dt);
      if (this.off * Math.sign(this.by) < 0) {
        if (Math.abs(this.off) > 9 && !this.fwd) {
          this.fwd = true;
          this.o.onForward?.();
        }
      }
      if (Math.abs(this.off) > Math.abs(this.by) + 3 && this.k >= 1) this.past = Math.max(this.past, Math.abs(this.off - this.by));
      if (Math.floor(o0) !== Math.floor(this.off)) this.minute();
      const n = Math.floor(this.k * 5 + 0.02);
      if (n > this.bells && n < 5) this.bell(n);
      if (n !== this.bells) this.bells = n;
      if (d) this.o.onTurn?.(this.k);
      /* let go there, or stay there a moment, and it is done */
      if (
        this.there(this.off) &&
        Math.abs(this.off - this.target()) < 0.6 &&
        (!press || key !== 0 || this.keys || this.stick_ > 2.4 || Math.abs(want) < 0.001)
      ) {
        this.tok += dt;
        if (this.tok > 0.12) this.land();
      } else this.tok = 0;
      /* left alone, the second hand goes on */
      if (!this.pushed) this.go(dt);
    }
    if (ph === 'land' && this.pt > 0.34) {
      this.set('still');
      this.o.onStill?.();
    }
    if (ph === 'still' && this.pt > (this.o.still ?? 1.7)) {
      this.set('back');
      /* one second, the wrong way */
      this.sec -= 1;
      this.kick = -1;
      this.tock(0.9);
    }
    if (ph === 'back' && this.pt > 1.05) {
      this.set('on');
      this.o.onTick?.();
      this.tock(1.15);
      snd((d, t) => {
        A.nz(d, t, 0.02, 0.4, { f: 2500, q: 2 });
        A.osc(d, t, 280, 0.05, 0.4, { to: 200 });
      });
    }
    if (ph === 'on') {
      this.go(dt);
      if (this.pt > 2.1) this.win({ way: this.off < 0 === this.by < 0 ? 'back' : 'round', secs: this.t, past: Math.round(this.past) }, 0.35);
    }
    this.kick = damp(this.kick, 0, 9, dt);
    if (ph !== 'still' && ph !== 'back' && ph !== 'land') this.life += dt * lerp(1, 0.35, this.k * (ph === 'on' ? 0 : 1));
    /* how quiet it has got */
    const q = ph === 'on' ? 1 : ph === 'still' || ph === 'back' ? 0 : 1 - 0.85 * this.k;
    this.room.set(0.5 * q, lerp(0.7, 1, ph === 'on' ? 1 : 1 - this.k), ph === 'on' ? 0.25 : 0.1);
    this.hum.set(this.pushed || ph === 'land' || ph === 'still' || ph === 'back' ? 0 : 0.35, 1, 0.03);
    this.dim = damp(this.dim, ph === 'still' || ph === 'back' ? 0.95 : lerp(0.62, 0.9, ph === 'on' ? 0 : this.k), 5, dt);
    if (E.draw && this.cv.parentElement) this.cv.parentElement.style.background = `rgba(3,8,9,${this.dim.toFixed(3)})`;
  }
  private target() {
    return this.by + 720 * Math.round((this.off - this.by) / 720);
  }
  private there(o: number) {
    return Math.abs(o - (this.by + 720 * Math.round((o - this.by) / 720))) < 1.3;
  }
  private go(dt: number) {
    const s = this.sec;
    this.sec += dt;
    if (Math.floor(s) !== Math.floor(this.sec)) this.tock(0.35);
  }
  private tock(v: number) {
    snd(
      (d, t) => {
        A.nz(d, t, 0.014, 0.5 * v, { f: 3300, q: 3 });
        A.osc(d, t, 1150, 0.02, 0.14 * v, { w: 'triangle', to: 700 });
      },
      { rev: 0.04 + 0.2 * v },
    );
  }
  /** a tooth of the little wheel behind it */
  private minute() {
    const k = this.k;
    snd((d, t) => {
      A.nz(d, t, 0.012, 0.16 + 0.22 * k, { f: lerp(2900, 1500, k), q: 3 });
      if (k > 0.8) A.osc(d, t, 96, 0.05, 0.24 * k, { to: 60 });
    });
    if (k > 0.8) buzz(8, 0.2);
  }
  /** the five bells of the town, the way they sound from last to first */
  private bell(i: number) {
    snd((d, t) => A.bellAt(d, t, hz(BELLS[5 - i] - 12), 0.075 + 0.012 * i, 3.4), { rev: 0.9 });
  }
  private land() {
    this.off = this.target();
    this.pushed = false;
    this.set('land');
    buzz(90, 0.8);
    this.o.onTurn?.(1);
    snd(
      (d, t) => {
        A.nz(d, t, 0.03, 0.7, { f: 1300, q: 1.6 });
        A.osc(d, t, 128, 0.16, 0.8, { to: 58 });
        A.bellAt(d, t + 0.02, hz(BELLS[0] - 24), 0.3, 6);
      },
      { rev: 0.7 },
    );
  }

  // ---------- the picture
  private paint() {
    const L = this.L,
      { W, H } = L,
      R = L.R,
      [cx, cy] = L.c,
      gold = '#c79f3f',
      tall = this.tall;
    this.pic = bake(W, H, (g) => {
      /* enamel */
      g.fillStyle = grad(g, 0, 0, 0, H, [0, tone(gold, 0.36)], [0.16, tone(gold, 0.12)], [0.7, tone(gold, -0.1)], [1, tone(gold, -0.42)]);
      g.fillRect(0, 0, W, H);
      const r = rng(8);
      for (let i = 0; i < 2600; i++) {
        const x = r() * W,
          y = r() * H;
        g.fillStyle = noise2(x * 0.02, y * 0.02) > 0.52 ? `rgba(110,64,10,${0.1 * r()})` : `rgba(255,244,200,${0.1 * r()})`;
        g.fillRect(x, y, 1 + r() * 2, 1 + r() * 2);
      }
      /* years of frying */
      for (let i = 0; i < 9; i++) {
        const x = r() * W,
          l = 20 + r() * 60,
          y = H - 150 + r() * 60;
        g.fillStyle = grad(g, 0, y, 0, y + l, [0, 'rgba(110,60,8,0)'], [1, 'rgba(110,60,8,.3)']);
        g.beginPath();
        g.ellipse(x, y + l * 0.6, 3 + r() * 3, l * 0.6, 0, 0, TAU);
        g.fill();
      }
      for (const [x, y, s] of [
        [0.2, 0.86, 9],
        [0.71, 0.1, 6],
        [0.93, 0.62, 7],
      ]) {
        const e: P2[] = [];
        for (let i = 0; i < 8; i++)
          e.push([W * x + Math.cos((i / 8) * TAU) * s * (0.6 + 0.6 * r()), H * y + Math.sin((i / 8) * TAU) * s * (0.6 + 0.6 * r())]);
        through(g, e, true);
        g.fillStyle = '#2a2622';
        g.fill();
        g.strokeStyle = 'rgba(255,240,200,.6)';
        g.lineWidth = 1.4;
        g.stroke();
      }
      /* chrome above and below */
      for (const [y, h] of tall
        ? [
            [0, 20],
            [H - 78, 26],
          ]
        : [
            [0, 24],
            [H - 66, 28],
          ]) {
        g.save();
        g.shadowColor = 'rgba(40,20,0,.6)';
        g.shadowBlur = 14;
        g.shadowOffsetY = 5;
        g.fillStyle = '#999';
        g.fillRect(-10, y, W + 20, h);
        g.restore();
        brushed(g, 0, y, W, h, '#a9aca6', 4 + y);
        g.fillStyle = 'rgba(255,255,255,.65)';
        g.fillRect(0, y + h * 0.22, W, 2);
        g.fillStyle = 'rgba(30,26,20,.5)';
        g.fillRect(0, y + h - 3, W, 3);
      }
      if (!tall)
        for (const [x, lab] of [
          [110, 'Left'],
          [W - 110, 'Right'],
        ] as [number, string][]) {
          /* burner knobs */
          const y = 396;
          g.save();
          g.shadowColor = 'rgba(50,24,0,.7)';
          g.shadowBlur = 18;
          g.shadowOffsetY = 9;
          g.fillStyle = '#2a2520';
          g.beginPath();
          g.arc(x, y, 58, 0, TAU);
          g.fill();
          g.restore();
          g.fillStyle = grad(g, x - 50, y - 50, x + 50, y + 50, [0, '#57504a'], [0.5, '#2c2723'], [1, '#14110f']);
          g.beginPath();
          g.arc(x, y, 55, 0, TAU);
          g.fill();
          g.save();
          g.translate(x, y);
          g.rotate(x < 300 ? 0 : 0.12);
          rr(g, -14, -54, 28, 108, 12);
          g.fillStyle = grad(g, -14, 0, 14, 0, [0, '#6a625a'], [0.4, '#4a433d'], [1, '#1d1916']);
          g.fill();
          g.fillStyle = '#efe2c4';
          g.fillRect(-2, -50, 4, 24);
          g.restore();
          g.fillStyle = 'rgba(60,30,4,.72)';
          g.font = `600 19px ${OV}`;
          g.textAlign = 'center';
          g.fillText(lab, x, y - 76);
          g.font = `600 15px ${OV}`;
          for (const [a, s] of [
            [-0.95, 'Off'],
            [0.75, 'High'],
          ] as [number, string][])
            g.fillText(s, x + Math.sin(a) * 82, y - Math.cos(a) * 74);
        }
      /* the hole the clock sits in */
      g.save();
      g.shadowColor = 'rgba(40,18,0,.75)';
      g.shadowBlur = 26;
      g.shadowOffsetY = 10;
      g.fillStyle = '#777';
      g.beginPath();
      g.arc(cx, cy, R + 27, 0, TAU);
      g.fill();
      g.restore();
      for (const [r0, a, b] of [
        [R + 28, '#fdfdf8', '#5e5f5a'],
        [R + 20, '#6f706a', '#f4f4ee'],
        [R + 9, '#f6f6f0', '#7c7c76'],
      ] as [number, string, string][]) {
        g.fillStyle = grad(
          g,
          cx - r0 * 0.7,
          cy - r0 * 0.8,
          cx + r0 * 0.6,
          cy + r0 * 0.8,
          [0, a],
          [0.45, tone('#8d8e88', 0)],
          [0.55, tone('#a5a69f', 0.2)],
          [1, b],
        );
        g.beginPath();
        g.arc(cx, cy, r0, 0, TAU);
        g.fill();
      }
      /* the arm the knob sits on */
      const [kx, ky] = L.knob,
        a = Math.atan2(ky - cy, kx - cx);
      g.fillStyle = 'rgba(60,30,4,.8)';
      g.font = `600 ${tall ? 18 : 16}px ${OV}`;
      g.textAlign = 'center';
      g.save();
      g.translate(kx, ky);
      if (!tall) g.fillText('Push to set', 54, -62);
      else g.fillText('Push to set', -118, 66);
      g.restore();
      void a;
      g.fillStyle = 'rgba(40,20,4,.5)';
      g.beginPath();
      g.arc(kx + 2, ky + 5, 43, 0, TAU);
      g.fill();
      g.fillStyle = grad(g, kx - 40, ky - 40, kx + 40, ky + 40, [0, '#f2f2ec'], [0.5, '#8b8c86'], [1, '#d9d9d2']);
      g.beginPath();
      g.arc(kx, ky, 41, 0, TAU);
      g.fill();
      /* what is stuck on it */
      const nw = this.o.news ?? ['Clocks go back tonight', 'Turn back one hour before you turn in.'],
        [nx, ny] = L.news;
      g.save();
      g.translate(nx, ny);
      g.rotate(-0.055);
      const w = tall ? 242 : 262,
        h = tall ? 132 : 146;
      sheet(g, -w / 2, -h / 2, w, h, { c: '#e2d6b8', torn: true, seed: 5, shadow: 10 });
      g.fillStyle = '#231c15';
      g.textAlign = 'left';
      const big = tall ? 24 : 29;
      g.font = `400 ${big}px ${CAP}`;
      wrap(g, nw[0], -w / 2 + 14, -h / 2 + big + 8, w - 28, big * 1.02);
      g.font = `400 ${tall ? 16.6 : 18}px ${CP}`;
      wrap(g, nw[1], -w / 2 + 14, h / 2 - (tall ? 30 : 38), w - 26, tall ? 19 : 21);
      g.restore();
      tape(g, nx + 4, ny - h / 2 - 1, 74, 24, 0.05, '', { seed: 2, c: '#e9dcb4' });
      const [tx, ty] = L.tape;
      tape(g, tx, ty, tall ? 192 : 236, tall ? 38 : 46, 0.045, this.o.note ?? '5 min fast. On purpose.', { size: tall ? 18 : 20.5, seed: 9 });
      /* a tube light somewhere above it */
      g.fillStyle = grad(g, 0, 0, 0, H * 0.5, [0, 'rgba(255,248,220,.34)'], [1, 'rgba(255,248,220,0)']);
      g.fillRect(0, 0, W, H * 0.5);
    });
    this.face = bake(R * 2 + 4, R * 2 + 4, (g) => {
      const c = R + 2;
      g.translate(c, c);
      const f = g.createRadialGradient(-R * 0.2, -R * 0.3, R * 0.1, 0, 0, R);
      f.addColorStop(0, '#fff7df');
      f.addColorStop(0.75, '#efe0b8');
      f.addColorStop(1, '#c9ac72');
      g.fillStyle = f;
      g.beginPath();
      g.arc(0, 0, R, 0, TAU);
      g.fill();
      g.save();
      g.clip();
      grain(g, -R, -R, R * 2, R * 2, 900, 0.09, 6);
      g.restore();
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * TAU,
          m = i % 5 === 0;
        g.strokeStyle = '#2a2018';
        g.lineWidth = m ? 5 : 1.8;
        line(g, [Math.sin(a) * R * 0.95, -Math.cos(a) * R * 0.95], [Math.sin(a) * R * (m ? 0.86 : 0.9), -Math.cos(a) * R * (m ? 0.86 : 0.9)]);
        g.stroke();
      }
      g.fillStyle = '#2a2018';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (let i = 1; i <= 12; i++) {
        const a = (i / 12) * TAU;
        g.font = `800 ${R * 0.215}px ${OV}`;
        g.fillText(String(i), Math.sin(a) * R * 0.7, -Math.cos(a) * R * 0.7 + R * 0.016);
      }
      g.font = `600 ${R * 0.082}px ${OV}`;
      g.fillStyle = 'rgba(60,40,20,.6)';
      g.fillText('Electric', 0, R * 0.33);
      g.textBaseline = 'alphabetic';
    });
  }
  private hand(g: G, a: number, l: number, w: number, c: string, tail = 0.16) {
    const R = this.L.R;
    g.save();
    g.rotate(a);
    line(g, [-w * 0.5, R * tail], [-w, 0], [-w * 0.42, -R * l * 0.86], [0, -R * l], [w * 0.42, -R * l * 0.86], [w, 0], [w * 0.5, R * tail]);
    g.closePath();
    g.shadowColor = 'rgba(40,20,4,.5)';
    g.shadowBlur = 5;
    g.shadowOffsetX = 3;
    g.shadowOffsetY = 5;
    g.fillStyle = c;
    g.fill();
    g.restore();
  }
  draw(g: G) {
    const L = this.L,
      { W, H } = L,
      R = L.R,
      [cx, cy] = L.c,
      [hr, mn] = this.o.from ?? [22, 9],
      min = hr * 60 + mn + this.off,
      shake = this.phase === 'land' ? Math.sin(this.pt * 90) * 2.4 * (1 - this.pt / 0.34) : 0;
    g.save();
    g.translate(shake, 0);
    put(g, this.pic, 0, 0);
    put(g, this.face, cx - R - 2, cy - R - 2);
    /* hands */
    g.save();
    g.translate(cx, cy);
    this.hand(g, ((min / 720) % 1) * TAU, 0.52, 8.5, '#201811');
    const push = this.in_.x;
    this.hand(g, ((min / 60) % 1) * TAU, 0.84, 6, '#201811');
    this.hand(g, ((this.sec + this.kick * 0) / 60) * TAU + this.kick * 0.03, 0.88, 2.4, '#b8301f', 0.24);
    g.fillStyle = '#b8301f';
    g.beginPath();
    g.arc(0, 0, 7.5, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.4)';
    g.beginPath();
    g.arc(-2, -2.4, 2.4, 0, TAU);
    g.fill();
    g.restore();
    this.glass(g);
    this.knob(g, push);
    /* the first time: which way round */
    const a0 = this.phase === 'look' ? smooth(0.9, 1.7, this.t) : this.phase === 'turn' && this.k < 0.12 ? 1 - smooth(0.04, 0.12, this.k) : 0;
    if (a0 > 0.01) {
      const m = ((min / 60) % 1) * TAU - PI / 2,
        q = (this.t * 0.55) % 1,
        r = R * 0.62;
      g.save();
      g.globalAlpha = a0 * 0.95;
      g.strokeStyle = 'rgba(200,80,47,.95)';
      g.lineWidth = 7;
      g.lineCap = 'round';
      g.beginPath();
      for (let i = 0; i <= 24; i++) {
        const b = m - 0.16 - (i / 24) * 1.5 * smooth(0, 0.6, q);
        g.lineTo(cx + Math.cos(b) * (r + 2 * Math.sin(i)), cy + Math.sin(b) * (r + 2 * Math.sin(i * 1.3)));
      }
      g.stroke();
      const b = m - 0.16 - 1.5 * smooth(0, 0.6, q),
        hx = cx + Math.cos(b) * r,
        hy = cy + Math.sin(b) * r;
      g.translate(hx, hy);
      g.rotate(b);
      line(g, [17, 14], [0, -4], [-17, 14]);
      g.stroke();
      g.restore();
    }
    g.restore();
    /* everything else falls away */
    const d = clamp((this.dim - 0.6) / 0.35),
      v = g.createRadialGradient(cx, cy, R * lerp(1.7, 1.02, d), cx, cy, R * lerp(this.tall ? 3 : 3.4, 1.9, d));
    v.addColorStop(0, 'rgba(6,6,10,0)');
    v.addColorStop(1, `rgba(6,6,10,${lerp(0.62, 0.95, d)})`);
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
    /* soft edges, so that it is a stove and not a card */
    g.save();
    g.globalCompositeOperation = 'destination-out';
    for (const [x0, y0, x1, y1] of [
      [0, 0, 46, 0],
      [W, 0, W - 46, 0],
      [0, 0, 0, 30],
      [0, H, 0, H - 40],
    ]) {
      g.fillStyle = grad(g, x0, y0, x1, y1, [0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']);
      g.fillRect(Math.min(x0, x1 || W), Math.min(y0, y1), x1 === x0 ? W : 46, y1 === y0 ? H : 40);
    }
    g.restore();
  }
  /** the glass, and what can be seen in it: the window behind us, the porch light, and the moths */
  private glass(g: G) {
    const L = this.L,
      R = L.R,
      [cx, cy] = L.c,
      s = this.life,
      deep = this.phase === 'still' || this.phase === 'back' ? 1 : this.k * (this.phase === 'on' ? 1 - smooth(0, 1.4, this.pt) : 1),
      a = lerp(0.42, 0.95, deep);
    g.save();
    g.beginPath();
    g.arc(cx, cy, R, 0, TAU);
    g.clip();
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = `rgba(28,34,58,${0.55 * deep})`;
    g.fillRect(cx - R, cy - R, R * 2, R * 2);
    g.globalCompositeOperation = 'screen';
    /* a window, bent by the glass */
    const wx = cx - R * 0.36,
      wy = cy - R * 0.36,
      ww = R * 0.62,
      wh = R * 0.6;
    g.globalAlpha = a * 0.5;
    g.fillStyle = '#26406a';
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        const x = wx + (i - 1) * ww * 0.5 + 4,
          y = wy + (j - 1) * wh * 0.5 + 4;
        through(
          g,
          [
            [x + (i ? 0 : 7), y + (j ? 0 : 7)],
            [x + ww * 0.5 - 8 - (i ? 5 : 0), y + (j ? 0 : 3)],
            [x + ww * 0.5 - 8, y + wh * 0.5 - 8 - (j ? 6 : 0)],
            [x + (i ? 0 : 4), y + wh * 0.5 - 8],
          ],
          true,
        );
        g.fill();
      }
    g.globalAlpha = 1;
    const px = wx + ww * 0.16,
      py = wy + wh * 0.08;
    glowAt(g, px, py, R * 0.5, '#ffb454', 0.95 * a);
    glowAt(g, px, py, R * 0.09, '#fff2cc', 1);
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 6; i++) {
      const b = s * (1.5 + i * 0.21) + i * 1.9,
        r = R * (0.1 + 0.035 * i) * (1 + 0.3 * Math.sin(s * 2.3 + i * 2));
      g.globalAlpha = Math.min(1, a * 1.1);
      moth(g, px + Math.cos(b) * r, py + Math.sin(b * 1.2) * r * 0.8, 0.5 + 0.06 * i, Math.abs(Math.sin(s * 17 + i * 2)), b + 1, '#f4dca8');
    }
    g.globalAlpha = 1;
    /* a shine on it */
    g.fillStyle = grad(
      g,
      cx - R,
      cy - R,
      cx + R * 0.4,
      cy + R * 0.6,
      [0, 'rgba(255,255,255,.36)'],
      [0.32, 'rgba(255,255,255,.07)'],
      [0.325, 'rgba(255,255,255,0)'],
    );
    g.fillRect(cx - R, cy - R, R * 2, R * 2);
    g.strokeStyle = 'rgba(40,24,8,.5)';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(cx, cy, R, 0, TAU);
    g.stroke();
    g.restore();
  }
  /** the knob and the two fingers on it */
  private knob(g: G, push: number) {
    const L = this.L,
      [x, y] = L.knob,
      a = (this.off / 60) * TAU,
      r = 33 - 3 * push,
      dy = 3 * push;
    g.save();
    g.translate(x, y + dy);
    g.save();
    g.shadowColor = 'rgba(30,14,0,.7)';
    g.shadowBlur = 14 * (1 - 0.7 * push);
    g.shadowOffsetY = 9 * (1 - 0.7 * push);
    g.fillStyle = '#555';
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.fill();
    g.restore();
    g.rotate(a);
    g.fillStyle = '#4d4e49';
    g.beginPath();
    for (let i = 0; i < 48; i++) {
      const b = (i / 48) * TAU;
      g.lineTo(Math.cos(b) * (i % 2 ? r : r - 3), Math.sin(b) * (i % 2 ? r : r - 3));
    }
    g.fill();
    g.rotate(-a);
    g.fillStyle = grad(g, -r, -r, r, r, [0, '#ffffff'], [0.4, '#a7a8a2'], [0.6, '#7d7e78'], [1, '#e6e6df']);
    g.beginPath();
    g.arc(0, 0, r - 6, 0, TAU);
    g.fill();
    g.rotate(a);
    g.fillStyle = '#b8301f';
    g.beginPath();
    g.arc(0, -r + 13, 3.6, 0, TAU);
    g.fill();
    g.restore();
    /* finger and thumb: they turn it a bit, let go, take it again */
    const vis =
      smooth(0.15, 0.75, this.t) * (this.phase === 'on' ? 1 - smooth(0.2, 1, this.pt) : this.phase === 'still' || this.phase === 'back' ? 1 : 1);
    if (vis < 0.02) return;
    const half = 1.15,
      q = (((a / half) % 1) + 1) % 1,
      tw = (q - 0.5) * half * (this.pushed ? 1 : 0),
      lift = this.pushed ? smooth(0.86, 1, Math.abs(q - 0.5) * 2) : this.phase === 'look' ? 1 : 0.2,
      off = (1 - vis) * 260 + (this.phase === 'look' ? 26 + 5 * Math.sin(this.t * 2.6) : 0);
    pinch(g, x + off * 0.62, y + dy + off * 0.8, tw - 0.5, r + 3 + lift * 7, this.h, L.from as P2);
  }
}
/** thumb and first finger on either side of something round, seen from above */
export function pinch(g: G, x: number, y: number, a: number, r: number, h: HandLook, from: P2) {
  const c = h.c,
    k = h.size ?? 1,
    d = Math.atan2(from[1] - y, from[0] - x),
    pt = (b: number, l: number): P2 => [x + Math.cos(b) * l, y + Math.sin(b) * l],
    bend = (p: P2[], w: number) => {
      g.lineCap = g.lineJoin = 'round';
      g.strokeStyle = tone(c, -0.76);
      g.lineWidth = w + 5;
      through(g, p);
      g.stroke();
      g.strokeStyle = c;
      g.lineWidth = w;
      through(g, p);
      g.stroke();
      g.strokeStyle = tone(c, 0.26);
      g.globalAlpha = 0.5;
      g.lineWidth = w * 0.26;
      through(
        g,
        p.map((q) => [q[0] - w * 0.16, q[1] - w * 0.2] as P2),
      );
      g.stroke();
      g.globalAlpha = 1;
    },
    palm = pt(d, 168 * k),
    wr = pt(d, 226 * k),
    n = Math.hypot(from[0] - wr[0], from[1] - wr[1]) + 60;
  /* sleeve */
  g.save();
  g.translate(wr[0], wr[1]);
  g.rotate(d);
  const sl = h.sleeve || '#4a4034',
    s0 = 44 * k;
  line(g, [0, -s0], [n, -s0 * 1.4], [n, s0 * 1.4], [0, s0]);
  g.closePath();
  g.fillStyle = grad(g, 0, -s0, 0, s0, [0, tone(sl, 0.14)], [0.5, sl], [1, tone(sl, -0.45)]);
  g.fill();
  if (h.check) {
    g.save();
    g.clip();
    g.globalAlpha = 0.62;
    g.fillStyle = h.check;
    for (let q = 6; q < n; q += 46 * k) g.fillRect(q, -s0 * 1.5, 23 * k, s0 * 3);
    for (const q of [-46, 0, 46]) g.fillRect(0, q * k - 10 * k, n, 21 * k);
    g.restore();
  }
  g.strokeStyle = tone(sl, -0.78);
  g.lineWidth = 3;
  g.stroke();
  g.restore();
  /* the three fingers that are not needed */
  for (const [o, l, w] of [
    [0.5, 78, 25],
    [0.36, 86, 27],
    [0.2, 92, 28],
  ])
    bend([pt(d + o * 0.62, 176 * k), pt(d + o + 0.1, 122 * k), pt(d + o * 1.5, l * k)], w * k);
  /* back of the hand */
  const e: P2[] = [
    pt(d - 0.34, 118 * k),
    pt(d + 0.02, 106 * k),
    pt(d + 0.36, 122 * k),
    pt(d + 0.27, 190 * k),
    pt(d + 0.19, 236 * k),
    pt(d - 0.19, 236 * k),
    pt(d - 0.29, 186 * k),
  ];
  through(g, e, true);
  g.fillStyle = grad(g, palm[0] - 60, palm[1] - 60, palm[0] + 60, palm[1] + 60, [0, tone(c, 0.14)], [0.5, c], [1, tone(c, -0.3)]);
  g.fill();
  g.strokeStyle = tone(c, -0.76);
  g.lineWidth = 2.6;
  g.stroke();
  /* finger over the top, thumb from below */
  const f = pt(d - 1.28 + a * 0.8, r + 10 * k),
    th = pt(d + 1.5 + a * 0.8, r + 10 * k);
  bend([pt(d - 0.24, 150 * k), pt(d - 0.62, 104 * k), pt(d - 0.98 + a * 0.3, 70 * k), f], 28 * k);
  bend([pt(d + 0.24, 170 * k), pt(d + 0.62, 108 * k), pt(d + 1.02 + a * 0.3, 74 * k), th], 31 * k);
  /* nails */
  for (const [q, b] of [
    [f, d - 1.28 + a * 0.8],
    [th, d + 1.5 + a * 0.8],
  ] as [P2, number][]) {
    g.save();
    g.translate(q[0], q[1]);
    g.rotate(b + PI);
    g.fillStyle = tone(c, 0.38);
    g.strokeStyle = 'rgba(80,36,20,.5)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.ellipse(2 * k, 0, 8 * k, 9.5 * k, 0, 0, TAU);
    g.fill();
    g.stroke();
    g.restore();
  }
}
/** words in a box */
export function wrap(g: G, s: string, x: number, y: number, w: number, lh: number) {
  let l = '';
  for (const q of s.split(' ')) {
    if (l && g.measureText(l + ' ' + q).width > w) {
      g.fillText(l, x, y);
      y += lh;
      l = q;
    } else l = l ? l + ' ' + q : q;
  }
  g.fillText(l, x, y);
  return y;
}
void PM;
void screwHead;
