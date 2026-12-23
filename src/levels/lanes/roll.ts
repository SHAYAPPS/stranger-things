// Rolling a ball. Hold, and the arm swings back; move, and it aims; let go. Everything after that is up to the floor.
import * as THREE from 'three';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { canvas, clamp, damp, lerp, rng, smooth, PI, V } from '../../core/util';
import { Mini } from '../../story/mini';
import { F } from '../../kit/signs';
import { VOICE } from '../../actors/cast';
import { snd } from '../whitlock/look';
import { Arm, Z0 } from './arm';
import type { Alley, Sheet10 } from './bowl';
import { HEAD, LX } from './oil';
type G = CanvasRenderingContext2D;
/** what a ball has done */
export interface Ball {
  /** how many fell, and how many are still up */
  hit: number;
  left: number;
  strike: boolean;
  spare: boolean;
  gutter: boolean;
  /** which ones stand, 1 to 10, the way bowlers number them */
  up: number[];
  /** which ball this was, counted from 1 */
  n: number;
}
export interface Rolled {
  frames: number;
  total: number;
  /** ten frames, all of them */
  whole: boolean;
}
export interface RollO {
  alley: Alley;
  sheet: Sheet10;
  /** stop after so many frames. Without it, it goes on until somebody has had enough */
  frames?: number;
  /** what the others have to say about it */
  onBall?: (b: Ball) => void;
  onFrame?: (frames: number, total: number) => void;
}
/** where one looks when one aims: the little arrows in the boards */
const ARROWS = -5.4,
  CARD = '#efe3c4';
export class Roll extends Mini<Rolled> {
  private st: 'take' | 'stand' | 'back' | 'fwd' | 'go' | 'look' = 'take';
  private k = 0;
  private x = 0.12;
  private aim = 0.12;
  private aimT = 0.12;
  private aimV = 0;
  private sw = 0;
  private long = 0;
  private tired = 0;
  private n = 0;
  private done = 0;
  private wasDown = false;
  private l: number;
  private x0: number;
  private hand = V();
  private eye = V();
  private at = V();
  private fov = 44;
  private first = true;
  private ring: THREE.Mesh;
  private card: HTMLCanvasElement;
  private cg: G;
  private strip = '';
  private tall: boolean;
  private late = (dt: number) => this.camera(dt);
  private quit = false;
  private arm!: Arm;
  constructor(public o: RollO) {
    const a = innerWidth / Math.max(1, innerHeight),
      tall = a < 0.95;
    super(tall ? 560 : Math.round(720 * a), tall ? Math.round(560 / a) : 720);
    this.tall = tall;
    Object.assign(this.cv.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100vh',
      maxWidth: 'none',
      maxHeight: 'none',
      filter: 'none',
    });
    this.l = o.alley.l;
    this.x0 = LX[this.l];
    this.help =
      E.input.dev === 'touch'
        ? [['Press', 'Swing back, slide to aim, let go']]
        : [
            ['A D', 'Step aside, or aim'],
            ['use', 'Hold, then let go'],
            ['alt', 'Enough'],
          ];
    [this.card, this.cg] = canvas(1040, 190);
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.052, 0.072, 28),
      new THREE.MeshBasicMaterial({ color: '#ffcf7a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.ring.rotation.x = -PI / 2;
    this.ring.scale.set(1, 2.6, 1);
    this.ring.renderOrder = 4;
  }
  private get me() {
    return E.player.a!;
  }
  start() {
    const P = E.player;
    this.arm = new Arm(this.me, this.o.alley);
    E.world!.scene.add(this.ring);
    E.late.push(this.late);
    P.lookTgt = V(this.x0, 0.4, HEAD);
    this.feet(Z0);
    this.eye.copy(E.cam.position);
    this.at.set(this.x0, 0.5, -8);
    this.fov = E.cam.fov;
    this.hand.copy(this.o.alley.at);
    this.st = 'take';
    this.k = 0;
  }
  stop() {
    super.stop();
    E.late = E.late.filter((f) => f !== this.late);
    this.ring.removeFromParent();
    this.ring.geometry.dispose();
    (this.ring.material as THREE.Material).dispose();
    const a = this.me,
      P = E.player;
    if (a) a.an.reach = {};
    P.crouch = false;
    P.lookTgt = null;
    P.vel.set(0, 0, 0);
    P.cy = P.yaw;
    const L = this.o.alley;
    if (L.phase === 'down') L.clear(true);
    else if (L.phase === 'ready') L.home();
  }
  /** the test player rolls one frame, straight, and goes home */
  auto() {
    this.bot = 1;
  }
  private feet(z: number) {
    const P = E.player,
      a = this.me;
    a.put(this.x0 + this.x - 0.2, 0, z, PI);
    P.pos = a.root.position;
    P.yaw = PI;
    P.vel.set(0, 0, 0);
  }
  private get on() {
    return this.held || E.input.down.has('use');
  }
  /** one press at a time: what was held down before does not count */
  private side(dt: number) {
    const i = E.input,
      dx = this.dx;
    this.dx = this.dy = 0;
    return { keys: clamp(i.mx + (i.down.has('right') ? 1 : 0) - (i.down.has('left') ? 1 : 0), -1, 1), drag: dx, dt };
  }
  step(dt: number) {
    const L = this.o.alley,
      P = E.player;
    if (this.bot) return this.byItself();
    if (this.ended) return;
    this.k += dt;
    const down = this.on,
      press = down && !this.wasDown,
      off = !down && this.wasDown;
    this.wasDown = down;
    const q = this.side(dt),
      enough = E.input.hit.has('alt') || (this.click && this.overQuit());
    this.click = false;
    if (enough) this.quit = true;
    if (this.quit && (this.st === 'stand' || this.st === 'take')) return this.over();
    const M = this.ring.material as THREE.MeshBasicMaterial,
      show = this.st === 'stand' ? 0.42 : this.st === 'back' ? 0.95 : 0;
    M.opacity = damp(M.opacity, show, 9, dt);
    if (this.st === 'take') {
      /* waits for Kyle, and for the ball */
      if (L.phase === 'ready') {
        const s = clamp((this.k - 0.1) / 0.55);
        if (this.k < 0.15) this.hand.copy(L.at);
        P.yaw = PI + 0.75 * Math.sin(clamp(this.k / 0.7) * PI);
        this.arm.lift(this.hand, s);
        if (s >= 1) {
          P.yaw = PI;
          this.st = 'stand';
          this.k = 0;
        }
      } else this.k = 0;
      this.move(q);
      return;
    }
    if (this.st === 'stand') {
      this.move(q);
      this.arm.carry(dt);
      if (press && this.k > 0.15 && !this.overQuit()) {
        this.st = 'back';
        this.k = 0;
        this.sw = this.long = this.tired = 0;
        this.aimV = 0;
      }
      return;
    }
    if (this.st === 'back') {
      this.sw = Math.min(1, this.k / 0.8);
      this.long = Math.max(0, this.k - 1.5);
      /* nobody can hold fourteen pounds behind them for ever */
      this.tired = damp(this.tired, clamp(this.long / 2.5), 3, dt);
      const w = E.input.dev === 'touch' ? 300 : 620;
      this.aimT = clamp(this.aimT + q.keys * dt * 0.62 + q.drag / w, -0.52, 0.52);
      this.aim = damp(this.aim, this.aimT + this.tired * 0.12 * Math.sin(this.t * 7.3) + this.tired * 0.05 * Math.sin(this.t * 17.1), 14, dt);
      this.arm.swing(smooth(0, 1, this.sw), smooth(0, 0.42, this.sw));
      if (off) {
        this.st = 'fwd';
        this.k = 0;
        P.crouch = true;
        snd(null, (g, t) => A.nz(g, t, 0.34, 0.1, { ty: 'bandpass', f: 380, to: 760, q: 1.4, a: 0.14 }), { v: 0.5 });
      }
      this.show();
      return;
    }
    if (this.st === 'fwd') {
      const T = 0.44,
        s = clamp(this.k / T);
      /* two steps, and the arm comes with them */
      if (s < 0.86) P.vel.z = -lerp(1.9, 3.3, s);
      this.arm.swing(this.sw - (this.sw + 0.16) * smooth(0, 1, s));
      if (s >= 1) {
        const b = L.b.p.clone(),
          dx = this.x0 + this.aim - b.x,
          a = Math.atan2(dx, b.z - ARROWS);
        L.roll(b.x - this.x0, a, clamp(0.25 + 0.75 * this.sw), 0, b);
        this.n++;
        this.st = 'go';
        this.k = 0;
      }
      return;
    }
    if (this.st === 'go') {
      this.arm.after(this.k);
      if (this.k > 1.1) P.crouch = false;
      if (L.phase === 'down') this.count();
      return;
    }
    if (this.st === 'look') {
      if (this.k > 1.05) {
        const all = this.o.sheet.clean;
        L.clear(all);
        this.feet(Z0);
        this.st = 'take';
        this.k = 0;
        this.x = clamp(this.x, -0.34, 0.42);
        if (this.o.sheet.over || (this.o.frames && this.done >= this.o.frames)) return this.over();
      }
      return;
    }
  }
  private show() {
    this.ring.position.set(this.x0 + this.aim, 0.006, ARROWS);
  }
  private move(q: { keys: number; drag: number; dt: number }) {
    const P = E.player;
    this.aimV = damp(this.aimV, q.keys, 9, q.dt);
    const x = clamp(this.x + this.aimV * q.dt * 0.85 + (this.held ? 0 : q.drag / 900), -0.34, 0.42),
      d = x - this.x;
    this.x = x;
    P.pos.x += d;
    P.vel.x = damp(P.vel.x, 0, 20, q.dt);
    P.vel.z = 0;
    P.pos.x = damp(P.pos.x, this.x0 + this.x - 0.2, 12, q.dt);
    /* whoever steps aside takes the aim along */
    this.aim += d * 0.75;
    this.aimT = this.aim = clamp(this.aim, -0.5, 0.5);
    this.show();
  }
  private count() {
    const L = this.o.alley,
      s = this.o.sheet,
      fresh = s.clean,
      hit = L.hit;
    s.rolls.push(hit);
    const left = L.up,
      b: Ball = {
        hit,
        left,
        strike: fresh && hit === 10,
        spare: !fresh && left === 0,
        gutter: hit === 0,
        up: L.pins.map((_, i) => (L.isUp(i) ? i + 1 : 0)).filter(Boolean),
        n: this.n,
      };
    const f = s.frames;
    if (f > this.done0) {
      this.done += f - this.done0;
      this.done0 = f;
      this.o.onFrame?.(f, s.total);
    }
    this.o.onBall?.(b);
    this.st = 'look';
    this.k = 0;
  }
  private done0 = -1;
  private over() {
    const s = this.o.sheet;
    this.win({ frames: this.done, total: s.total, whole: s.over }, 0.05);
  }
  private byItself() {
    const L = this.o.alley,
      s = this.o.sheet;
    if (this.ended) return;
    for (let i = 0; i < 3; i++) {
      L.hurry();
      L.roll(0.1, 0.0065, 0.7);
      L.hurry();
      this.count();
      L.clear(s.clean);
      L.hurry();
      if (this.done > 0) break;
    }
    this.over();
  }
  /** behind the shoulder; then after the ball, low, as far as somebody could go without being shouted at */
  private camera(dt: number) {
    if (this.ended && this.bot) return;
    const L = this.o.alley,
      c = E.cam,
      b = L.b.p,
      T = V(),
      Q = V();
    let f = this.tall ? 58 : 43,
      k = 5.5;
    if (this.done0 < 0) this.done0 = this.o.sheet.frames;
    if (this.st === 'go' || this.st === 'look') {
      const z = Math.max(HEAD + 4.1, b.z + 2.7);
      T.set(this.x0 - 0.36, lerp(0.52, 1.3, clamp((z + 7) / 7)), this.st === 'look' ? HEAD + 3.7 : z);
      Q.set(this.x0 + 0.02, lerp(0.34, 0.24, clamp(-b.z / 10)), Math.min(b.z - 3, HEAD + 0.6));
      f = this.tall ? 46 : 36;
      k = this.st === 'look' ? 2.4 : clamp(1.6 + this.k * 3.4, 0, 6.5);
    } else {
      const p = E.player.pos;
      T.set(this.x0 + this.x * 0.72 - 0.62, 1.52, Z0 + 1.95 + (this.st === 'fwd' ? -0.5 : 0));
      Q.set(this.x0 + this.aim * 0.55 - 0.06, 0.42, -8.4);
      if (this.st === 'take' && L.phase !== 'ready') {
        /* while somebody else is working there is time to look at the ball coming home */
        Q.lerp(V(0.2, 0.45, clamp(b.z, -9, -2.5)), L.b.home > 0.7 ? 0.28 : 0);
      }
      if (this.st === 'back') T.z += 0.16 * this.sw;
      k = this.st === 'take' ? 2.6 : 6;
      void p;
    }
    if (this.first) {
      this.first = false;
      this.eye.copy(T);
      this.at.copy(Q);
      this.fov = f;
    }
    const q = 1 - Math.exp(-k * dt);
    this.eye.lerp(T, q);
    this.at.lerp(Q, 1 - Math.exp(-(k + 1.5) * dt));
    this.fov = damp(this.fov, f, 3, dt);
    const sh = this.st === 'back' ? this.tired * 0.006 : 0;
    c.position.copy(this.eye);
    c.position.x += sh * Math.sin(this.t * 31) + 0.004 * Math.sin(this.t * 0.8);
    c.position.y += sh * Math.sin(this.t * 27 + 1) + 0.004 * Math.sin(this.t * 1.1);
    c.up.set(0, 1, 0);
    c.lookAt(this.at);
    c.fov = this.fov;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }
  private overQuit() {
    if (E.input.dev !== 'touch' && E.input.locked) return false;
    const [x, y, w, h] = this.quitBox();
    return this.cx > x && this.cx < x + w && this.cy > y && this.cy < y + h;
  }
  private quitBox(): [number, number, number, number] {
    return this.tall ? [this.W - 150, 92, 134, 48] : [this.W - 170, 96, 142, 46];
  }
  /** the sheet as somebody keeps it with a pencil on a string */
  private paint() {
    const s = this.o.sheet,
      key = s.rolls.join() + this.o.alley.up + this.st;
    if (key === this.strip) return;
    this.strip = key;
    const g = this.cg,
      W = 1040,
      H = 190,
      x0 = 178,
      bw = 72,
      r = rng(5);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    g.save();
    g.shadowColor = 'rgba(0,0,0,.55)';
    g.shadowBlur = 14;
    g.shadowOffsetY = 5;
    g.fillStyle = CARD;
    g.beginPath();
    g.moveTo(10, 14);
    g.lineTo(W - 12, 10);
    g.lineTo(W - 9, H - 18);
    g.lineTo(12, H - 14);
    g.closePath();
    g.fill();
    g.restore();
    g.fillStyle = 'rgba(120,80,30,.07)';
    for (let i = 0; i < 60; i++) g.fillRect(14 + r() * (W - 34), 16 + r() * (H - 40), 2 + r() * 26, 1.2);
    g.strokeStyle = '#7a5a3a';
    g.fillStyle = '#5b4632';
    g.lineWidth = 2;
    g.textBaseline = 'alphabetic';
    g.textAlign = 'center';
    g.font = `800 17px ${F.ov}`;
    const sums = s.sums,
      marks = s.marks;
    for (let i = 0; i < 10; i++) {
      const x = x0 + i * bw,
        w = i === 9 ? bw + 22 : bw;
      g.fillText(String(i + 1), x + w / 2, 34);
      g.strokeRect(x, 42, w, 112);
      for (let q = 0; q < (i === 9 ? 3 : 2); q++) g.strokeRect(x + (i === 9 ? 0 : 14) + q * (i === 9 ? 31.3 : 29), 42, i === 9 ? 31.3 : 29, 38);
    }
    const ink = (t: string, x: number, y: number, px: number, a = 0, col = '#2a2622') => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.font = `400 ${px}px ${F.mk}`;
      g.fillStyle = col;
      g.fillText(t, 0, 0);
      g.restore();
    };
    marks.forEach((m, i) => {
      const x = x0 + i * bw;
      m.forEach((t, q) => {
        if (t)
          ink(t, x + (i === 9 ? 15.6 : 28.5) + q * (i === 9 ? 31.3 : 29), 73, 30, r.r(-0.09, 0.09), t === 'X' || t === '/' ? '#a82c1e' : '#2a2622');
      });
      if (sums[i] !== null) ink(String(sums[i]), x + (i === 9 ? 47 : bw / 2), 138, 42, r.r(-0.05, 0.05));
    });
    /* the ones that are still up */
    g.fillStyle = '#5b4632';
    const id = this.me?.id || '';
    g.save();
    g.translate(92, 62);
    g.rotate(-0.03);
    const name = VOICE[id]?.n || this.me?.look.name || 'You';
    let px = 38;
    g.font = `400 ${px}px ${F.mk}`;
    px = Math.min(px, (px * 146) / g.measureText(name).width);
    g.font = `400 ${px}px ${F.mk}`;
    g.fillText(name, 0, 0);
    g.restore();
    const L = this.o.alley;
    L.pins.forEach((_, i) => {
      const row = i < 1 ? 0 : i < 3 ? 1 : i < 6 ? 2 : 3,
        n = i - (row * (row + 1)) / 2;
      g.beginPath();
      g.arc(92 + (n - row / 2) * 25, 146 - row * 17, 7, 0, 7);
      if (L.isUp(i)) g.fill();
      else {
        g.lineWidth = 1.6;
        g.stroke();
      }
    });
  }
  draw(g: G) {
    if (this.bot) return;
    this.paint();
    const w = this.tall ? this.W - 20 : 640,
      h = (w * 190) / 1040,
      a = clamp(this.t * 2),
      y = this.H - h - (this.tall ? 96 : 66) + (1 - a) * 80;
    g.globalAlpha = a;
    g.drawImage(this.card, this.tall ? 10 : 26, y, w, h);
    g.globalAlpha = 1;
    if (E.input.dev === 'touch' || !E.input.locked) {
      const [x, q, W, H] = this.quitBox();
      g.save();
      g.translate(x + W / 2, q + H / 2);
      g.rotate(0.02);
      g.shadowColor = 'rgba(0,0,0,.5)';
      g.shadowBlur = 8;
      g.fillStyle = CARD;
      g.fillRect(-W / 2, -H / 2, W, H);
      g.shadowBlur = 0;
      g.fillStyle = '#5b2c1c';
      g.font = `800 ${this.tall ? 23 : 21}px ${F.ov}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('Enough', 0, 1);
      g.restore();
    }
  }
}
