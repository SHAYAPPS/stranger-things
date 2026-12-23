// The workbench under the hands-on games of this folder (lantern, ledger, ring toss, photo booth, pencil and tape, score sheet, tablecloth).
// `Bench` is an overlay game that knows press, hold and let go for mouse, keys, gamepad and finger alike. `Stage` is one that plays with real,
// lit, three-dimensional things in front of the camera. Both keep the promise of `Mini`: run(), auto(), stop(), and a value at the end.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { Mini } from '../../story/mini';
import { ui } from '../../ui/ui';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import type { LightDef } from '../../core/world';
import type { Actor } from '../../actors/actor';
import { canvas, clamp, damp, lerp, rng, smooth, TAU, V } from '../../core/util';
export type G = CanvasRenderingContext2D;
export const CAP = 'Caprasimo,Georgia,serif',
  OV = 'Overpass,sans-serif',
  PM = "'Permanent Marker',cursive",
  CP = "'Courier Prime',monospace";
export const rr = (g: G, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
/** an upright phone, or a window shaped like one */
export const upright = () => innerWidth < innerHeight * 0.86;
export const io = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const out = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
/** goes past the end and comes back, like something with weight */
export const back = (t: number, k = 1.7) => {
  t = clamp(t) - 1;
  return 1 + (k + 1) * t * t * t + k * t * t;
};

/** a Builder whose boxes are centred in all three directions, for things that are held and turned */
export function mid(b = new Builder()) {
  const f = b.box.bind(b);
  b.box = (x, y, z, w, h, d, o) => f(x, y - h / 2, z, w, h, d, o);
  return b;
}

export abstract class Bench<T = void> extends Mini<T> {
  /** canvas units in one pixel of the page: letters below 13.5 * u are too small for a phone */
  u = 1;
  /** pressed, just pressed, just let go: finger, mouse button, E or A */
  on = false;
  hit = false;
  off = false;
  /** where the pointer has been since the last step, for drawing */
  trail: number[][] = [];
  /** steered by arrow keys or a stick, not by a pointer */
  keys = false;
  /** the test player is in a hurry (it is not being watched) */
  quick = false;
  private was_ = false;
  private armed_ = false;
  private rush_ = 0;
  private size_ = '';
  constructor(
    W: number,
    H: number,
    readonly full = false,
  ) {
    super(W, H);
    const c = this.cv,
      at = (e: PointerEvent) => {
        const r = c.getBoundingClientRect();
        return [((e.clientX - r.left) / (r.width || 1)) * this.W, ((e.clientY - r.top) / (r.height || 1)) * this.H];
      };
    let id = -1,
      px = 0,
      py = 0;
    if (full)
      Object.assign(c.style, {
        position: 'absolute',
        inset: '0',
        width: '100%',
        height: '100%',
        maxWidth: 'none',
        maxHeight: 'none',
        filter: 'none',
      });
    c.onpointerdown = (e) => {
      if (this.held && e.pointerId !== id) return;
      id = e.pointerId;
      [px, py] = at(e);
      this.cx = px;
      this.cy = py;
      this.trail.push([px, py]);
      this.click = this.held = true;
      this.keys = false;
      if (e.pointerType !== 'mouse') E.input.dev = 'touch';
      try {
        c.setPointerCapture(e.pointerId);
      } catch {
        /* the finger has gone already */
      }
      A.unlock();
    };
    c.onpointermove = (e) => {
      if (this.held && e.pointerId !== id) return;
      const l = e.getCoalescedEvents?.() || [];
      for (const q of l.length ? l : [e]) {
        const [x, y] = at(q);
        if (this.held) {
          this.dx += x - px;
          this.dy += y - py;
        }
        px = x;
        py = y;
        this.trail.push([x, y]);
      }
      this.cx = px;
      this.cy = py;
      this.keys = false;
    };
    c.onpointerup =
      c.onpointercancel =
      c.onlostpointercapture =
        (e) => {
          if (e.pointerId !== id) return;
          /* a mouse that is being caught loses its capture, but nobody has let go of the button */
          if (e.type === 'lostpointercapture' && e.pointerType === 'mouse' && E.input.mouse.down) return;
          this.held = false;
          id = -1;
        };
  }
  /** a letter size, but never smaller than can be read on a phone */
  fs(n: number) {
    return Math.max(n, 13.5 * this.u);
  }
  private measure() {
    const s = innerWidth + 'x' + innerHeight;
    if (s === this.size_) return;
    const first = !this.size_;
    this.size_ = s;
    if (this.full) {
      this.W = innerWidth || 1280;
      this.H = innerHeight || 720;
      /* sharp, but no more than five million points: a drawing as big as a cinema screen has to move too */
      const d = Math.min(clamp(devicePixelRatio || 1, 1, 2), Math.sqrt(5e6 / (this.W * this.H)));
      this.cv.width = Math.round(this.W * d);
      this.cv.height = Math.round(this.H * d);
      this.g.setTransform(d, 0, 0, d, 0, 0);
      this.cx = clamp(this.cx, 0, this.W);
      this.cy = clamp(this.cy, 0, this.H);
    } else {
      const w = this.cv.getBoundingClientRect().width;
      this.u = w > 20 ? this.W / w : 1;
    }
    this.layout(first);
  }
  /** the window has this size now (`first`: at the start) */
  protected layout(_first: boolean) {}
  /** arrow keys, WASD, sticks: push the cursor, `v` units a second at full tilt */
  protected steer(dt: number, v = this.H * 0.95) {
    const i = E.input;
    let x = i.mx,
      y = -i.my;
    if (!i.locked && i.dev === 'pad') {
      x += clamp(i.lx * 14, -1, 1);
      y += clamp(i.ly * 14, -1, 1);
    }
    if (Math.hypot(x, y) < 0.06) {
      this.rush_ = 0;
      return;
    }
    this.keys = true;
    this.rush_ = Math.min(1, this.rush_ + dt * 1.9);
    const s = v * (0.3 + 0.7 * this.rush_) * dt,
      ox = this.cx,
      oy = this.cy;
    this.cx = clamp(this.cx + x * s, 0, this.W);
    this.cy = clamp(this.cy + y * s, 0, this.H);
    this.dx += this.cx - ox;
    this.dy += this.cy - oy;
    this.trail.push([this.cx, this.cy]);
  }
  step(dt: number) {
    const i = E.input;
    this.measure();
    if (i.locked && (i.lx || i.ly)) {
      this.keys = false;
      this.trail.push([this.cx, this.cy]);
    }
    /* while the mouse is caught its button is "use". The press that catches it goes on until the button is let go */
    if (i.locked && this.held && !i.mouse.down) this.held = false;
    const p = this.held || i.down.has('use');
    /* whoever pressed E to come here is still holding it */
    if (!this.armed_) {
      this.armed_ = !p || this.click;
      if (!this.armed_) return this.play(dt);
    }
    this.on = p || this.click;
    this.hit = this.on && (!this.was_ || this.click);
    this.off = !this.on && this.was_;
    this.was_ = this.on;
    /* pressed on the keyboard or the pad, not with the button of a mouse */
    if (this.hit && i.hit.has('use') && !i.mouse.down && !this.held) this.keys = true;
    this.play(dt);
    this.trail.length = 0;
  }
  auto() {
    if (!this.bot) this.quick = this.t < 1;
    this.bot = 1;
  }
  /** the line of keys under the game, when the next part of it needs others */
  protected tell(help: [string, string][]) {
    if (this.help === help) return;
    this.help = help;
    if (this.cv.isConnected) ui.mini(this.cv, help, this.cls);
  }
  /** everything here is done on the things themselves, so the round buttons of a phone are in the way */
  private pads(on: boolean) {
    for (const e of document.querySelectorAll<HTMLElement>('.touch .tb,.touch .mo')) e.style.visibility = on ? '' : 'hidden';
  }
  start() {
    this.pads(false);
  }
  stop() {
    super.stop();
    this.pads(true);
  }
  /** one step of the game: on, hit, off, cx, cy, trail and dx, dy are up to date */
  abstract play(dt: number): void;
}

// ---------------------------------------------------------------- things in front of the lens
type Pose = { p: THREE.Vector3; q: THREE.Quaternion; f: number };
const M4 = new THREE.Matrix4(),
  UP = new THREE.Vector3(0, 1, 0),
  Q1 = new THREE.Quaternion(),
  N2 = new THREE.Vector2();
/** The whole window is the sheet (one unit is one pixel of the page), and what is played with is in the world, in `root` */
export abstract class Stage<T = void> extends Bench<T> {
  root = new THREE.Group();
  /** where the lens should be. While it is null the camera stays wherever it was */
  eye: THREE.Vector3 | null = null;
  look = V();
  fov = 40;
  /** how fast the camera follows `eye` and `look` (0: at once) */
  glide = 0;
  /** what is sharp, in metres from the lens; `soft` 0 switches the blur off */
  focus = 1;
  range = 0.6;
  soft = 0;
  /** 0 to 1 while the camera travels to the table */
  k = 0;
  /** seconds for that */
  travel = 0.6;
  /** metres: whatever is farther away than this cannot be seen from the table, so it need not be drawn either (0: everything) */
  deep = 0;
  private far_ = 0;
  /** people who stand or sit where the lens is. They are back when the game is over */
  gone: Actor[] = [];
  private cur_: { e: THREE.Vector3; l: THREE.Vector3; f: number } | null = null;
  private last_: Pose | null = null;
  private lamps_: LightDef[] = [];
  private keyWas_: (() => void) | null = null;
  private faceC_ = new THREE.Color();
  private rc = new THREE.Raycaster();
  private fnLate = (dt: number) => this.lens(E.paused ? 0 : dt);
  constructor() {
    super(innerWidth || 1280, innerHeight || 720, true);
  }
  /** make the things; `root` is in the world already */
  protected abstract build(): void;
  /** after the player's camera has moved and before the picture is drawn: put things where they belong */
  protected pose(_dt: number) {}
  start() {
    super.start();
    const w = E.world!;
    w.scene.add(this.root);
    this.faceC_.copy(E.pool.face.c);
    this.k = E.cine ? 1 : 0;
    this.build();
    E.late.push(this.fnLate);
  }
  stop() {
    super.stop();
    E.late = E.late.filter((h) => h !== this.fnLate);
    if (this.far_) E.cam.far = this.far_;
    this.far_ = 0;
    E.cam.updateProjectionMatrix();
    this.root.removeFromParent();
    this.root.traverse((o: any) => {
      if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
    });
    const w = E.world,
      L = this.lamps_;
    if (w) w.lights = w.lights.filter((l) => !L.includes(l));
    this.lamps_ = [];
    this.keyWas_?.();
    this.keyWas_ = null;
    E.pool.face.i = 0;
    E.pool.face.c.copy(this.faceC_);
    for (const a of this.gone) a.root.visible = true;
    this.sweep();
    /* walking away from the table instead of being somewhere else at once */
    const from = this.last_;
    this.last_ = null;
    if (!from || E.cine || !this.eye) return;
    let t = 0;
    const home = (dt: number) => {
      t += dt;
      const c = E.cam,
        a = 1 - io(t / 0.5);
      if (a <= 0 || E.cine) {
        E.late = E.late.filter((h) => h !== home);
        return;
      }
      c.position.lerp(from.p, a);
      c.quaternion.slerp(from.q, a);
      c.fov = lerp(c.fov, from.f, a);
      c.updateProjectionMatrix();
      c.updateMatrixWorld();
    };
    E.late.push(home);
  }
  /** throw away textures and materials that were made for this game only */
  protected sweep() {}
  private lens(dt: number) {
    const c = E.cam;
    this.k = Math.min(1, this.k + dt / this.travel);
    if (this.eye) {
      const u = (this.cur_ ??= { e: this.eye.clone(), l: this.look.clone(), f: this.fov });
      if (this.glide) {
        const a = 1 - Math.exp(-this.glide * dt);
        u.e.lerp(this.eye, a);
        u.l.lerp(this.look, a);
        u.f = lerp(u.f, this.fov, a);
      } else {
        u.e.copy(this.eye);
        u.l.copy(this.look);
        u.f = this.fov;
      }
      const a = io(this.k);
      Q1.setFromRotationMatrix(M4.lookAt(u.e, u.l, UP));
      c.position.lerp(u.e, a);
      c.quaternion.slerp(Q1, a);
      c.fov = lerp(c.fov, u.f, a);
      if (this.deep && this.k >= 1) {
        this.far_ ||= c.far;
        c.far = this.deep;
      }
      c.updateProjectionMatrix();
      c.updateMatrixWorld();
      this.last_ = { p: c.position.clone(), q: c.quaternion.clone(), f: c.fov };
    }
    /* the player's camera shows them again in every frame */
    for (const a of this.gone) a.root.visible = false;
    this.pose(dt);
    if (this.soft) {
      const p = E.post.p;
      p.dof = this.soft;
      p.focus = this.focus;
      p.range = this.range;
    }
  }
  /** a lamp of our own, gone when the game is over. It comes before the lamps of the level */
  protected light(p: THREE.Vector3, c: string, i: number, r: number, pri = 6): LightDef {
    const l: LightDef = { p, c: new THREE.Color(c), i, r, on: true, k: 1, v: 1, ph: 0, pri };
    this.lamps_.push(l);
    E.world!.lights.push(l);
    return l;
  }
  /** the one lamp that throws shadows */
  protected key(p: THREE.Vector3, t: THREE.Vector3, c: string, i: number, ang = 0.7, r = 5) {
    const K = E.pool.key;
    if (!this.keyWas_) {
      const was = {
        c: K.color.clone(),
        i: K.intensity,
        p: K.position.clone(),
        t: K.target.position.clone(),
        a: K.angle,
        d: K.distance,
        n: K.shadow.normalBias,
        b: K.shadow.bias,
        s: K.shadow.autoUpdate,
      };
      this.keyWas_ = () => {
        K.color.copy(was.c);
        K.intensity = was.i;
        K.position.copy(was.p);
        K.target.position.copy(was.t);
        K.angle = was.a;
        K.distance = was.d;
        K.shadow.normalBias = was.n;
        K.shadow.bias = was.b;
        K.shadow.autoUpdate = was.s;
      };
    }
    K.color.set(c);
    K.intensity = i;
    K.position.copy(p);
    K.target.position.copy(t);
    K.angle = ang;
    K.distance = r;
    /* small things on a table need finer shadows than people in a street */
    K.shadow.normalBias = 0.0025;
    K.shadow.bias = -0.0008;
    K.shadow.autoUpdate = true;
    return K;
  }
  /** a line from the lens through the cursor, or through any place on the sheet */
  protected ray(x = this.cx, y = this.cy) {
    this.rc.setFromCamera(N2.set((x / this.W) * 2 - 1, 1 - (y / this.H) * 2), E.cam);
    return this.rc;
  }
  /** where that line meets the plane through `o` with normal `n` */
  protected plane(o: THREE.Vector3, n: THREE.Vector3, x = this.cx, y = this.cy): THREE.Vector3 | null {
    const r = this.ray(x, y).ray,
      d = r.direction.dot(n);
    if (Math.abs(d) < 1e-5) return null;
    const t = V().copy(o).sub(r.origin).dot(n) / d;
    return t > 0 ? V().copy(r.origin).addScaledVector(r.direction, t) : null;
  }
  /** the place on the sheet where a point of the world is seen */
  protected onSheet(p: THREE.Vector3): [number, number] {
    const q = V().copy(p).project(E.cam);
    return [((q.x + 1) / 2) * this.W, ((1 - q.y) / 2) * this.H];
  }
  /** dusk along the lower edge: the line of keys has to be read over paper and lamplight too */
  protected foot(g: G, a = 0.62) {
    this.foot_ += ((this.help.length && !this.ended ? 1 : 0) - this.foot_) * 0.12;
    const k = a * this.foot_ * smooth(0.3, 1, this.k);
    if (k < 0.01) return;
    const h = Math.max(96, this.H * 0.17),
      q = g.createLinearGradient(0, this.H - h, 0, this.H);
    q.addColorStop(0, 'rgba(12,7,5,0)');
    q.addColorStop(0.55, `rgba(12,7,5,${k * 0.72})`);
    q.addColorStop(1, `rgba(12,7,5,${k})`);
    g.fillStyle = q;
    g.fillRect(0, this.H - h, this.W, h);
  }
  private foot_ = 0;
  /** how far the lens has to be from something `w` by `h` metres big to see all of it */
  protected fit(w: number, h: number, fov = this.fov) {
    const t = Math.tan((fov * Math.PI) / 360);
    return Math.max(h / 2 / t, w / 2 / (t * (this.W / this.H)));
  }
}

// ---------------------------------------------------------------- noises
/** what one steers with, in the line of keys: the mouse (or these keys), or the stick of a gamepad */
export const stick = (keys = 'Mouse') => (E.input.dev === 'pad' ? 'Stick' : keys);
/** build a small sound: `f` gets a place to connect to and the time. Nothing happens while there is no sound (tests, first second) */
export function snd(o: Parameters<typeof A.node>[0], f: (d: AudioNode, t: number) => void) {
  if (!A.c || A.c.state !== 'running') return;
  f(A.node({ rev: 0.1, ...o }), A.c.currentTime + 0.004);
}
/** something rubbing on something for as long as it moves: grains of noise that follow the speed (0 to 1) */
export class Rub {
  private at = 0;
  constructor(
    private f: (d: AudioNode, t: number, v: number) => void,
    private every = 0.045,
    private o: Parameters<typeof A.node>[0] = {},
  ) {}
  tick(dt: number, v: number) {
    this.at -= dt;
    if (v < 0.03 || this.at > 0) return;
    this.at = this.every * (0.8 + Math.random() * 0.4);
    snd({ rev: 0.05, ...this.o }, (d, t) => this.f(d, t, clamp(v)));
  }
}

// ---------------------------------------------------------------- paper
const sheets = new Map<string, HTMLCanvasElement>();
/** a piece of paper with fibres and age in it. Kept, so asking twice is free */
export function paper(col = '#efe2c4', w = 512, h = 512, o: { seed?: number; old?: number; fibre?: number } = {}) {
  const key = [col, w, h, o.seed, o.old, o.fibre].join();
  let c = sheets.get(key);
  if (c) return c;
  const [cv, g] = canvas(w, h),
    r = rng(o.seed ?? 11),
    old = o.old ?? 1;
  g.fillStyle = col;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 1500; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '70,44,20' : '255,250,235'},${r.r(0.015, 0.06)})`;
    const a = r.r(1, 5);
    g.fillRect(r() * w, r() * h, a, r.r(1, 3));
  }
  g.lineWidth = 0.7;
  for (let i = 0; i < ((w * h) / 5200) * (o.fibre ?? 1); i++) {
    const x = r() * w,
      y = r() * h,
      a = r() * TAU,
      l = r.r(5, 26);
    g.strokeStyle = `rgba(${r() < 0.4 ? '90,60,30' : '255,252,240'},${r.r(0.05, 0.16)})`;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + r.r(-5, 5), y + Math.sin(a) * l * 0.5 + r.r(-5, 5), x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  if (old) {
    const q = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.55);
    q.addColorStop(0, 'rgba(110,66,22,0)');
    q.addColorStop(1, `rgba(110,66,22,${0.2 * old})`);
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
  }
  sheets.set(key, (c = cv));
  return c;
}
/** brushed metal with a lifetime of rings and sleeves on it. Kept */
export function metal(w = 1024, h = 640, o: { seed?: number; col?: string } = {}) {
  const key = ['metal', w, h, o.seed, o.col].join();
  let c = sheets.get(key);
  if (c) return c;
  const [cv, g] = canvas(w, h),
    r = rng(o.seed ?? 5);
  g.fillStyle = o.col ?? '#a39d92';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < h * 5; i++) {
    const y = r() * h,
      l = r.r(0.1, 0.9) * w;
    g.fillStyle = `rgba(${r() < 0.5 ? '255,250,238' : '38,30,22'},${r.r(0.02, 0.07)})`;
    g.fillRect(r.r(-0.3, 1) * w, y, l, r.r(0.4, 1.5));
  }
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = `rgba(${r() < 0.6 ? '255,252,244' : '30,22,14'},${r.r(0.05, 0.2)})`;
    g.lineWidth = r.r(0.5, 1.3);
    const x = r() * w,
      y = r() * h,
      a = r() * TAU,
      q = r.r(14, 120);
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * q * 0.5 + 6, y + Math.sin(a) * q * 0.5, x + Math.cos(a) * q, y + Math.sin(a) * q * 0.6);
    g.stroke();
  }
  sheets.set(key, (c = cv));
  return c;
}
/** boards of a table or a desk, seen from above. Kept */
export function wood(w = 1024, h = 640, o: { seed?: number; col?: string; boards?: number } = {}) {
  const key = ['wood', w, h, o.seed, o.col, o.boards].join();
  let c = sheets.get(key);
  if (c) return c;
  const [cv, g] = canvas(w, h),
    r = rng(o.seed ?? 5),
    n = o.boards ?? 4;
  g.fillStyle = o.col ?? '#6e4628';
  g.fillRect(0, 0, w, h);
  for (let b = 0; b < n; b++) {
    const y0 = (b * h) / n,
      bh = h / n;
    g.save();
    g.beginPath();
    g.rect(0, y0, w, bh);
    g.clip();
    g.fillStyle = `rgba(${r() < 0.5 ? '255,214,160' : '20,8,2'},${r.r(0.02, 0.1)})`;
    g.fillRect(0, y0, w, bh);
    /* the grain runs round a knot */
    const kx = r() * w,
      ky = y0 + r.r(0.2, 0.8) * bh,
      has = r() < 0.6;
    for (let i = 0; i < bh * 0.9; i++) {
      const y = y0 + r() * bh,
        p = r() * TAU;
      g.strokeStyle = `rgba(${r() < 0.62 ? '28,12,4' : '255,206,150'},${r.r(0.03, 0.15)})`;
      g.lineWidth = r.r(0.5, 2);
      g.beginPath();
      for (let x = -10; x <= w + 10; x += 24) {
        const d = has ? Math.exp(-Math.pow((x - kx) / 90, 2)) * Math.sign(y - ky) * 24 * Math.exp(-Math.abs(y - ky) / 46) : 0,
          q = y + Math.sin(x * 0.006 + p) * 3 + d;
        x < 0 ? g.moveTo(x, q) : g.lineTo(x, q);
      }
      g.stroke();
    }
    if (has) {
      const q = g.createRadialGradient(kx, ky, 1, kx, ky, 17);
      q.addColorStop(0, 'rgba(24,9,2,.85)');
      q.addColorStop(1, 'rgba(24,9,2,0)');
      g.fillStyle = q;
      g.beginPath();
      g.ellipse(kx, ky, 20, 13, 0, 0, 7);
      g.fill();
    }
    g.fillStyle = 'rgba(10,4,1,.6)';
    g.fillRect(0, y0, w, 1.8);
    g.fillStyle = 'rgba(255,220,170,.12)';
    g.fillRect(0, y0 + 2, w, 1.4);
    g.restore();
  }
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = `rgba(${r() < 0.5 ? '255,226,180' : '14,6,2'},${r.r(0.05, 0.16)})`;
    g.lineWidth = r.r(0.5, 1.2);
    const x = r() * w,
      y = r() * h,
      a = r.r(-0.5, 0.5),
      l = r.r(10, 90);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  sheets.set(key, (c = cv));
  return c;
}
/** a slip of paper with a few words on it, stuck down with a bit of tape. Returns its box */
export function slip(
  g: G,
  text: string,
  x: number,
  y: number,
  o: { size?: number; rot?: number; a?: number; font?: string; col?: string; bg?: string; tape?: boolean; max?: number; sub?: string } = {},
) {
  const s = o.size ?? 17,
    f = o.font ?? PM,
    a = o.a ?? 1;
  if (a <= 0.01) return { x, y, w: 0, h: 0 };
  g.save();
  g.font = `${s}px ${f}`;
  let k = 1;
  const tw = g.measureText(text).width;
  if (o.max && tw > o.max) k = o.max / tw;
  let sw = 0;
  if (o.sub) {
    g.font = `600 ${Math.max(13.5, s * 0.72)}px ${OV}`;
    sw = g.measureText(o.sub).width;
  }
  const w = Math.max(tw * k, sw) + s * 1.7,
    h = s * (o.sub ? 2.9 : 1.95);
  g.globalAlpha *= a;
  g.translate(x, y);
  g.rotate(o.rot ?? -0.02);
  g.shadowColor = 'rgba(0,0,0,.45)';
  g.shadowBlur = 9;
  g.shadowOffsetY = 3;
  g.fillStyle = o.bg ?? '#efe2c4';
  g.fillRect(-w / 2, -h / 2, w, h);
  g.shadowColor = 'transparent';
  g.drawImage(paper(o.bg ?? '#efe2c4', 256, 128, { old: 0.6 }), -w / 2, -h / 2, w, h);
  if (o.tape !== false) {
    g.fillStyle = 'rgba(236,220,170,.62)';
    g.rotate(0.05);
    g.fillRect(-s * 1.3, -h / 2 - s * 0.38, s * 2.6, s * 0.76);
    g.rotate(-0.05);
  }
  g.fillStyle = o.col ?? '#2a2217';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${s * k}px ${f}`;
  g.fillText(text, 0, o.sub ? -s * 0.42 : s * 0.08);
  if (o.sub) {
    g.font = `600 ${Math.max(13.5, s * 0.72)}px ${OV}`;
    g.fillStyle = '#5a4a34';
    g.fillText(o.sub, 0, s * 0.72);
  }
  g.restore();
  return { x: x - w / 2, y: y - h / 2, w, h };
}
/** a ring that breathes: take it here */
export function here(g: G, x: number, y: number, t: number, r = 30, col = '255,206,130') {
  const q = 0.5 + 0.5 * Math.sin(t * 4.2);
  g.save();
  g.lineWidth = 5.5;
  g.strokeStyle = 'rgba(20,14,8,.34)';
  g.beginPath();
  g.arc(x, y, r + 5 * q, 0, TAU);
  g.stroke();
  g.lineWidth = 3;
  g.strokeStyle = `rgba(${col},${0.5 + 0.5 * q})`;
  g.beginPath();
  g.arc(x, y, r + 5 * q, 0, TAU);
  g.stroke();
  g.restore();
}
/** a ring that closes while something is held, drawn like a pencil line */
export function ring(g: G, x: number, y: number, r: number, k: number, col = '#ffb454') {
  g.save();
  g.lineCap = 'round';
  g.lineWidth = Math.max(3, r * 0.14);
  g.strokeStyle = 'rgba(20,14,8,.5)';
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.stroke();
  g.strokeStyle = col;
  g.beginPath();
  g.arc(x, y, r, -TAU / 4, -TAU / 4 + TAU * clamp(k));
  g.stroke();
  g.restore();
}
export { clamp, damp, lerp, smooth };
