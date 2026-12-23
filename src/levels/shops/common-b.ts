// What Second Reel, The Hobby Horse, Toivo's and the Quarter Moon have in common: one painted sheet for all paper in a shop,
// parts that move and are switched off with the room, a till with a drawer, small sounds of their own, and an afternoon's worth of things to touch.
import * as THREE from 'three';
import type { Inter, LightDef, World } from '../../core/world';
import type { Dir } from '../../story/director';
import { minds } from '../../play/talk';
import { shell, type Lot, type ShellO, type Shop } from './shell';
import { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { F, fit } from '../../kit/signs';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { canvas, damp, PI, rng, V } from '../../core/util';
export type G = CanvasRenderingContext2D;
export type Pt = (g: G, w: number, h: number) => void;
/** the afternoon a shop is visited on */
export type Day = 'mon' | 'wed' | 'sat';
/** where a camera can stand in a shop, and what it looks at */
export type Shots = Record<string, [THREE.Vector3, THREE.Vector3]>;
/** from numbers in the shop's own coordinates */
export const shots = (S: Shop, o: Record<string, [Pt3, Pt3]>): Shots =>
  Object.fromEntries(Object.entries(o).map(([k, [a, b]]) => [k, [S.at(...a), S.at(...b)]]));
type Pt3 = [number, number, number];
/** the town has eight days and a shop has three: before, while everybody is out looking for Toby, and after */
export const kind = (d?: string): Day => (!d || d === 'mon' ? 'mon' : d === 'sat' || d === 'sun' || d === 'week' ? 'sat' : 'wed');
/** [name, width, height, painter] */
export type Cell = [string, number, number, Pt];
/**
 * One canvas for everything that is printed, painted or written in a shop: one texture, one material, one draw call.
 * It costs nothing until somebody comes near (`wake`), then it is painted a few cells a frame.
 */
export class Sheet {
  tex: THREE.Texture;
  /** lit by the room */
  m: THREE.Material;
  private g: G;
  private spot = new Map<string, { x: number; y: number; w: number; h: number; f: Pt }>();
  private todo: string[] = [];
  private asleep = true;
  readonly H: number;
  /** W pixels wide and as high as it turns out to be, but no higher than `max` */
  constructor(
    readonly key: string,
    readonly W: number,
    max: number,
    cells: Cell[],
    rough = 0.82,
  ) {
    /* the tallest first, each as low as it will go, beside and on top of the others */
    const P = 3,
      top: [x: number, y: number, w: number][] = [[0, 0, W]];
    let used = 0;
    for (const [n, w, h, f] of [...cells].sort((a, b) => b[2] - a[2] || b[1] - a[1])) {
      const ww = w + P * 2;
      let X = 0,
        Y = Infinity;
      for (let i = 0; i < top.length && top[i][0] + ww <= W; i++) {
        let y = 0;
        for (let k = i; k < top.length && top[k][0] < top[i][0] + ww; k++) y = Math.max(y, top[k][1]);
        if (y < Y) ((Y = y), (X = top[i][0]));
      }
      const rest = top.flatMap(([a, y, b]): [number, number, number][] => [
        ...(a < X ? [[a, y, Math.min(b, X - a)] as [number, number, number]] : []),
        ...(a + b > X + ww ? [[Math.max(a, X + ww), y, Math.min(b, a + b - X - ww)] as [number, number, number]] : []),
      ]);
      top.splice(0, top.length, ...[...rest, [X, Y + h + P * 2, ww] as [number, number, number]].sort((a, b) => a[0] - b[0]));
      used = Math.max(used, Y + h + P * 2);
      this.spot.set(n, { x: X + P, y: Y + P, w, h, f });
      this.todo.push(n);
    }
    this.H = Math.ceil(used / 4) * 4;
    if (!(this.H <= max)) console.error(`sheet ${key}: ${this.H} high, ${max} is the limit`);
    const [c, g] = canvas(W, this.H);
    this.g = g;
    g.fillStyle = '#b9ac90';
    g.fillRect(0, 0, W, this.H);
    this.tex = canvasTex(c);
    this.m = mat(null, { map: this.tex, rough, key: 'sheet ' + key });
  }
  has(n: string) {
    return this.spot.has(n);
  }
  uv(n: string): [number, number, number, number] {
    const s = this.spot.get(n);
    if (!s) throw new Error(`sheet ${this.key} has no ${n}`);
    return [s.x / this.W, 1 - (s.y + s.h) / this.H, (s.x + s.w) / this.W, 1 - s.y / this.H];
  }
  /** height over width */
  shape(n: string) {
    const s = this.spot.get(n)!;
    return s.h / s.w;
  }
  private one(n: string) {
    const { x, y, w, h, f } = this.spot.get(n)!,
      g = this.g,
      /* on a canvas of its own: a browser copies a whole sheet each time the sheet is drawn onto itself */
      [own, o] = canvas(w, h);
    f(o, w, h);
    g.drawImage(own, x, y);
    /* a rim of its own color, so that neighbors do not shine through from far away */
    g.imageSmoothingEnabled = false;
    g.drawImage(own, 0, 0, w, 1, x, y - 3, w, 3);
    g.drawImage(own, 0, h - 1, w, 1, x, y + h, w, 3);
    g.drawImage(own, 0, 0, 1, h, x - 3, y, 3, h);
    g.drawImage(own, w - 1, 0, 1, h, x + w, y, 3, h);
    g.imageSmoothingEnabled = true;
    own.width = own.height = 0;
  }
  /** paint it all, now */
  now() {
    for (const n of this.todo.splice(0)) this.one(n);
    this.asleep = false;
    this.tex.needsUpdate = true;
  }
  /** paint it in this level as soon as the camera is within r metres of p; from close by it is finished at once */
  wake(w: World, p: THREE.Vector3, r = 32) {
    if (!this.asleep) return;
    const up = () => {
      const d = E.cam.position.distanceTo(p);
      if (d > r && this.asleep) return;
      const t = performance.now();
      while (this.todo.length && (d < 13 || performance.now() - t < 3)) this.one(this.todo.shift()!);
      if (this.todo.length) return;
      if (this.asleep) {
        this.asleep = false;
        this.tex.needsUpdate = true;
      }
      w.ups = w.ups.filter((u) => u !== up);
    };
    w.ups.push(up);
  }
  /** paint one cell again: a price that changed, a card that was turned over */
  again(n: string, f?: Pt) {
    const s = this.spot.get(n);
    if (!s) return;
    if (f) s.f = f;
    if (this.todo.includes(n)) return;
    this.one(n);
    this.tex.needsUpdate = true;
  }
  /** upright, facing +z, `w` metres wide */
  pic(b: Builder, n: string, x: number, y: number, z: number, w: number, h = w * this.shape(n), tint: any = '#ffffff') {
    const [a, c, d, e] = this.uv(n);
    b.use(this.m, tint);
    b.pic(x, y, z, w, h, a, c, d, e);
  }
  /** lying flat, its top edge away from you when you look along -z */
  lay(b: Builder, n: string, x: number, y: number, z: number, w: number, yaw = 0, tint: any = '#ffffff') {
    b.push()
      .t(x, y, z)
      .ry(yaw)
      .rx(-PI / 2);
    this.pic(b, n, 0, 0, 0, w, undefined, tint);
    b.pop();
  }
  /** a box with a painted front and plain sides */
  carton(b: Builder, n: string, x: number, y: number, z: number, w: number, d: number, side: any, yaw = 0, h = w * this.shape(n)) {
    b.push().t(x, y, z).ry(yaw);
    b.use(M.paint(), side);
    b.box(0, 0, 0, w, h, d);
    this.pic(b, n, 0, h / 2, d / 2 + 0.0015, w * 0.985, h * 0.99);
    b.pop();
  }
}
const sheets = new Map<string, Sheet>();
/** the same sheet every time a level is opened */
export const sheet = (key: string, W: number, H: number, cells: () => Cell[], rough?: number) => {
  let s = sheets.get(key);
  if (!s) sheets.set(key, (s = new Sheet(key, W, H, cells(), rough)));
  return s;
};
// ---- parts that move
/**
 * `shell`, plus a group for whatever moves. It stands where the shop's builder stands and goes dark with the room.
 * The group is there from the first line of `inside`, `S.room` and `S.door` only after it.
 */
export function shop(w: World, l: Lot, o: ShellO, inside: (b: Builder, S: Shop, L: THREE.Group) => void): Shop {
  const L = new THREE.Group();
  const S = shell(w, l, o, (b, c) => {
    L.position.copy(c.at(0, 0, 0));
    L.rotation.y = c.yaw(0);
    L.updateMatrixWorld();
    inside(b, c, L);
  });
  S.room.g.add(L);
  S.obj.live = L;
  return S;
}
/** every frame, but only while somebody can see the inside */
export const tick = (w: World, S: Shop, f: (dt: number, t: number) => void) => w.ups.push((dt, t) => S.room.on && f(dt, t));
/** one part, with its own origin at x, y, z */
export function part(to: THREE.Object3D, x: number, y: number, z: number, f: (b: Builder) => void, yaw = 0) {
  const b = new Builder(null);
  b.cast = false;
  f(b);
  const g = b.build();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  to.add(g);
  return g;
}
/** a ring standing up, facing z: a wheel, a rim */
export const hoop = (b: Builder, x: number, y: number, z: number, R: number, r: number, seg = 24, sides = 5) =>
  b.surf(
    seg,
    sides,
    (u, v) => {
      const a = u * Math.PI * 2,
        c = v * Math.PI * 2,
        q = R + Math.cos(c) * r;
      return [x + Math.cos(a) * q, y + Math.sin(a) * q, z + Math.sin(c) * r];
    },
    { closed: true },
  );
/** something that swings open and shut: `open` is where it should be (0..1), `f` moves it */
export class Swing {
  open = 0;
  k = 0;
  constructor(
    private f: (k: number) => void,
    private v = 9,
  ) {
    f(0);
  }
  step(dt: number) {
    if (this.k === this.open) return;
    this.k = damp(this.k, this.open, this.v, dt);
    if (Math.abs(this.k - this.open) < 0.001) this.k = this.open;
    this.f(this.k);
  }
}
/** the materials these shops share with the rest of the town, so that they cost nothing extra */
export const M = {
  paint: () => mat(null, { rough: 0.55, key: 'ipaint' }),
  dark: () => mat(null, { rough: 0.45, key: 'iblack' }),
  chrome: () => mat(null, { rough: 0.2, metal: 0.95 }),
  wood: () => mat('wood', { rough: 0.6 }),
  cloth: () => mat('fabric', { rough: 1 }),
  matte: () => mat(null, { rough: 0.92, key: 'bmatte' }),
  shiny: () => mat(null, { rough: 0.16, env: 1.2, key: 'bshiny' }),
  glass: () => mat(null, { rough: 0.05, metal: 0, transparent: true, opacity: 0.2, env: 2.2, key: 'bglass' }),
};
/** a till. `ring()` slides the drawer out with a bell, `shut()` pushes it back */
export interface Till {
  ring(): void;
  shut(): void;
  open: boolean;
  p: THREE.Vector3;
}
/** it faces the one who takes the money: keys and drawer on +z. Call it from inside `shop` */
export function till(
  w: World,
  S: Shop,
  b: Builder,
  L: THREE.Group,
  x: number,
  y: number,
  z: number,
  yaw: number,
  col: string,
  flag?: [Sheet, string],
): Till {
  b.push().t(x, y, z).ry(yaw);
  b.use(M.dark(), col);
  b.box(0, 0.11, 0, 0.42, 0.02, 0.4, { r: 0.006 });
  for (const s of [1, -1]) b.box(s * 0.2, 0, 0, 0.02, 0.11, 0.4);
  b.box(0, 0, -0.19, 0.42, 0.11, 0.02);
  b.push().ry(-PI / 2);
  b.prism(
    [
      [-0.19, 0.13],
      [0.19, 0.13],
      [0.19, 0.17],
      [0.05, 0.265],
      [0.0, 0.275],
      [-0.035, 0.43],
      [-0.19, 0.43],
    ],
    -0.2,
    0.2,
  );
  b.pop();
  b.push().t(0, 0.219, 0.122).rx(0.6);
  b.use(M.paint());
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++) {
      b.col(i === 5 ? (j ? '#c0432e' : '#3a5a48') : i === 4 ? '#8a8d86' : '#efe8d6');
      b.box(-0.145 + i * 0.058, 0, -0.056 + j * 0.036, 0.036, 0.012, 0.024);
    }
  b.pop();
  if (flag) {
    b.push().t(0, 0.352, -0.0145).rx(-0.22);
    flag[0].pic(b, flag[1], 0, 0, 0.002, 0.26);
    b.pop();
    b.push().t(0, 0.36, -0.1905).ry(PI);
    flag[0].pic(b, flag[1], 0, 0, 0.001, 0.26);
    b.pop();
  }
  b.pop();
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  L.add(g);
  const drawer = part(g, 0, 0.01, 0, (b) => {
    b.use(M.dark(), col);
    b.box(0, 0, 0.196, 0.37, 0.094, 0.014, { r: 0.004 });
    b.use(M.paint(), '#3a3f3c');
    b.box(0, 0, 0, 0.35, 0.006, 0.37);
    for (let i = 0; i < 5; i++) b.box(-0.172 + i * 0.086, 0, 0, 0.004, 0.045, 0.37);
    b.box(0, 0, 0.06, 0.35, 0.045, 0.004);
    const r = rng(7);
    for (let i = 0; i < 4; i++) {
      b.col(['#6a7f62', '#7a8a6a', '#6f8468', '#5f7a5c'][i]);
      b.box(-0.129 + i * 0.086, 0.006, -0.06, 0.066, 0.006 + r() * 0.018, 0.15);
    }
    b.use(M.chrome(), '#d8dcd8');
    for (let i = 0; i < 26; i++)
      b.cyl(-0.129 + (i % 4) * 0.086 + r.r(-0.02, 0.02), 0.006 + r() * 0.012, 0.12 + r.r(-0.035, 0.035), 0.011, 0.011, 0.002, 8);
    b.use(M.chrome(), '#b8b4a4');
    b.cyl(0, 0.06, 0.204, 0.012, 0.012, 0.0, 10);
  });
  const sw = new Swing((k) => (drawer.position.z = k * 0.25), 14);
  const T: Till = {
    open: false,
    p: g.getWorldPosition(V()),
    ring() {
      if (T.open) return;
      T.open = true;
      sw.open = 1;
      snd('till', T.p);
    },
    shut() {
      if (!T.open) return;
      T.open = false;
      sw.open = 0;
      snd('tillshut', T.p);
    },
  };
  tick(w, S, (dt) => sw.step(dt));
  return T;
}
// ---- things written by hand
export interface CardO {
  bg?: string;
  fg?: string;
  font?: string;
  wt?: number;
  /** ruled like an index card */
  ruled?: boolean;
  /** a border of this colour */
  rim?: string;
  tape?: boolean;
  align?: CanvasTextAlign;
  /** how much of the height the letters take */
  k?: number;
  seed?: number;
  /** letters of the first line, in this colour */
  head?: string;
}
/** a card, a sign, a label: one line of writing under the other, each as large as fits */
export const card =
  (text: string | string[], o: CardO = {}): Pt =>
  (g, w, h) => {
    const L = Array.isArray(text) ? text : [text],
      r = rng((o.seed ?? 3) + L.join('').length * 7);
    g.fillStyle = o.bg ?? '#f3ead2';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < (w * h) / 900; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '70,44,20' : '255,250,235'},${r.r(0.02, 0.07)})`;
      g.fillRect(r() * w, r() * h, r.r(1, w * 0.2), r.r(1, 3));
    }
    if (o.ruled) {
      g.strokeStyle = 'rgba(80,120,170,.4)';
      g.lineWidth = Math.max(1, h / 160);
      for (let y = h * 0.24; y < h; y += h * 0.125) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.stroke();
      }
      g.strokeStyle = 'rgba(190,60,50,.5)';
      g.beginPath();
      g.moveTo(0, h * 0.17);
      g.lineTo(w, h * 0.17);
      g.stroke();
    }
    if (o.rim) {
      g.strokeStyle = o.rim;
      g.lineWidth = Math.max(2, Math.min(w, h) * 0.035);
      const q = g.lineWidth * 1.4;
      g.strokeRect(q, q, w - q * 2, h - q * 2);
    }
    const n = L.length,
      lh = (h * 0.84) / n,
      al = o.align ?? 'center',
      x = al === 'left' ? w * 0.08 : al === 'right' ? w * 0.92 : w / 2;
    L.forEach((t, i) => {
      g.fillStyle = i === 0 && o.head ? o.head : (o.fg ?? '#2a2a3a');
      fit(g, t, x, h * 0.08 + lh * (i + 0.54), w * 0.86, lh * (o.k ?? 0.82), o.font ?? F.mk, o.wt ?? 400, al);
    });
    if (o.tape) {
      g.fillStyle = 'rgba(236,222,170,.62)';
      g.save();
      g.translate(w / 2, h * 0.03);
      g.rotate(r.r(-0.08, 0.08));
      g.fillRect(-w * 0.14, -h * 0.06, w * 0.28, h * 0.13);
      g.restore();
    }
  };
/** a price tag: round corners, a hole, a price */
export const tag =
  (price: string, bg = '#f2d25a', fg = '#7a1f18'): Pt =>
  (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = fg;
    fit(g, price, w / 2, h * 0.56, w * 0.86, h * 0.8, F.mk);
  };
// ---- small sounds that only these shops make
type Snd =
  | 'till'
  | 'tillshut'
  | 'beads'
  | 'tape'
  | 'tapeout'
  | 'pops'
  | 'marbles'
  | 'marble'
  | 'pump'
  | 'hiss'
  | 'buzz'
  | 'snip'
  | 'coins'
  | 'claw'
  | 'bumper'
  | 'flip'
  | 'tilt'
  | 'slush'
  | 'gumball'
  | 'choo'
  | 'glide'
  | 'drawer'
  | 'ding'
  | 'spin'
  | 'squeak'
  | 'pull'
  | 'whoop'
  | 'chatter'
  | 'windup'
  | 'plink'
  | 'honk'
  | 'clip';
export function snd(n: Snd, p?: THREE.Vector3, v = 1, r = 1) {
  const c = A.c;
  if (!c || c.state !== 'running') return;
  const d = A.node({ p, v, rev: 0.1, ref: 2.2 }),
    t = c.currentTime + 0.005,
    R = Math.random;
  switch (n) {
    case 'till':
      A.nz(d, t, 0.03, 0.5, { f: 1500, q: 1.5 });
      A.bellAt(d, t + 0.05, 1760 * r, 0.5, 1.1, false);
      A.nz(d, t + 0.07, 0.14, 0.3, { f: 700, to: 1500, q: 0.8 });
      A.osc(d, t + 0.2, 150, 0.08, 0.5, { to: 80 });
      for (let i = 0; i < 6; i++) A.osc(d, t + 0.21 + i * 0.022 + R() * 0.01, 3800 + R() * 2600, 0.05, 0.05);
      break;
    case 'tillshut':
      A.nz(d, t, 0.12, 0.25, { f: 1300, to: 600, q: 0.8 });
      A.osc(d, t + 0.12, 130, 0.09, 0.8, { to: 60 });
      A.nz(d, t + 0.12, 0.03, 0.5, { f: 2100, q: 1.2 });
      break;
    case 'drawer':
      A.nz(d, t, 0.22, 0.22, { f: 420, to: 900, q: 0.9, a: 0.03 });
      A.osc(d, t + 0.2, 170, 0.06, 0.4, { to: 90 });
      break;
    case 'beads':
      for (let i = 0; i < 26; i++) {
        const q = t + Math.pow(R(), 1.4) * 0.9;
        A.osc(d, q, 2100 + R() * 2600, 0.025, 0.05 + R() * 0.06, { w: 'triangle' });
        if (i % 3 === 0) A.nz(d, q, 0.012, 0.16, { f: 4200 + R() * 2000, q: 2.5 });
      }
      break;
    case 'tape':
      A.nz(d, t, 0.05, 0.4, { f: 1100, q: 1 });
      A.osc(d, t + 0.05, 210, 0.06, 0.5, { to: 110, w: 'triangle' });
      A.nz(d, t + 0.13, 0.03, 0.45, { f: 1900, q: 1.6 });
      break;
    case 'tapeout':
      A.nz(d, t, 0.03, 0.5, { f: 1600, q: 1.5 });
      A.osc(d, t, 260, 0.07, 0.35, { to: 420, w: 'triangle' });
      A.nz(d, t + 0.1, 0.06, 0.3, { f: 1000, q: 1 });
      break;
    case 'pops':
      for (let i = 0; i < 18; i++) {
        const q = t + Math.pow(R(), 0.7) * 2.6;
        A.nz(d, q, 0.012, 0.4 * R() + 0.2, { f: 1500 + R() * 1800, q: 1.2 });
        A.osc(d, q, 340 + R() * 200, 0.03, 0.2, { to: 150 });
      }
      break;
    case 'marbles':
      for (let i = 0; i < 34; i++) {
        const q = t + Math.pow(R(), 1.5) * 1.1;
        A.osc(d, q, 3000 + R() * 3400, 0.03 + R() * 0.03, 0.05 + 0.07 * R());
      }
      break;
    case 'marble':
      for (let i = 0; i < 5; i++) A.osc(d, t + i * 0.13 * Math.pow(0.78, i), 3900 * r, 0.05, 0.16 * Math.pow(0.66, i));
      break;
    case 'pump':
      A.nz(d, t, 0.13, 0.3, { f: 300, to: 760, q: 1.2, a: 0.02 });
      A.osc(d, t, 95, 0.16, 0.5, { to: 125, w: 'triangle' });
      A.nz(d, t + 0.15, 0.02, 0.3, { f: 2100, q: 2 });
      break;
    case 'hiss':
      A.nz(d, t, 1.5, 0.22, { f: 2600, to: 900, q: 0.6, a: 0.05, hold: true });
      A.osc(d, t + 1.45, 90, 0.1, 0.6, { to: 55 });
      break;
    case 'buzz':
      A.osc(d, t, 118 * r, 1.1, 0.13, { w: 'sawtooth', a: 0.04, hold: true, vib: 14, vf: 9 });
      A.nz(d, t, 1.1, 0.05, { f: 3300, q: 0.7, a: 0.05, hold: true });
      break;
    case 'snip':
      for (let i = 0; i < 3; i++) {
        A.nz(d, t + i * 0.17, 0.035, 0.3, { f: 5200, to: 7400, q: 1.4 });
        A.nz(d, t + i * 0.17 + 0.05, 0.02, 0.25, { f: 3600, q: 2 });
      }
      break;
    case 'coins':
      for (let i = 0; i < 4; i++) {
        A.osc(d, t + i * 0.09, 4100 + R() * 1500, 0.09, 0.12);
        A.osc(d, t + i * 0.09, 6500 + R() * 1200, 0.05, 0.06);
        A.nz(d, t + i * 0.09, 0.02, 0.24, { f: 2400, q: 1.6 });
      }
      break;
    case 'claw':
      A.osc(d, t, 72 * r, 0.5, 0.2, { w: 'square', a: 0.03, hold: true });
      A.osc(d, t, 145 * r, 0.5, 0.06, { w: 'sawtooth', a: 0.03, hold: true });
      break;
    case 'bumper':
      A.osc(d, t, 95, 0.09, 0.8, { to: 60 });
      A.nz(d, t, 0.025, 0.6, { f: 1300, q: 1 });
      A.bellAt(d, t + 0.01, 1180 * r, 0.16, 0.6, false);
      break;
    case 'flip':
      A.osc(d, t, 130 * r, 0.05, 0.7, { to: 70 });
      A.nz(d, t, 0.022, 0.6, { f: 900, q: 1 });
      break;
    case 'tilt':
      A.osc(d, t, 210, 0.7, 0.3, { to: 48, w: 'sawtooth' });
      A.nz(d, t, 0.06, 0.6, { f: 500, q: 0.8 });
      break;
    case 'slush':
      A.nz(d, t, 1.7, 0.2, { f: 700, to: 420, q: 1.1, a: 0.08, hold: true });
      for (let i = 0; i < 9; i++) A.osc(d, t + 0.1 + i * 0.17 + R() * 0.06, 260 + R() * 160, 0.09, 0.12, { to: 480 });
      break;
    case 'gumball':
      for (let i = 0; i < 7; i++) A.nz(d, t + i * 0.055, 0.02, 0.25, { f: 1500, q: 2 });
      for (let i = 0; i < 7; i++) A.osc(d, t + 0.45 + i * 0.09, 900 - i * 70 + R() * 80, 0.05, 0.2, { w: 'triangle' });
      A.nz(d, t + 1.1, 0.03, 0.5, { f: 1900, q: 1.3 });
      break;
    case 'choo':
      A.osc(d, t, 740 * r, 0.6, 0.1, { a: 0.03, hold: true, vib: 9, vf: 6 });
      A.osc(d, t, 932 * r, 0.6, 0.09, { a: 0.03, hold: true, vib: 9, vf: 6 });
      A.nz(d, t, 0.6, 0.05, { f: 2400, q: 1, a: 0.04, hold: true });
      break;
    case 'glide':
      A.nz(d, t, 0.6, 0.16, { f: 900, to: 420, q: 0.8, a: 0.06 });
      break;
    case 'ding':
      A.bellAt(d, t, 1320 * r, 0.5, 1.6, false);
      break;
    case 'spin':
      A.nz(d, t, 0.5, 0.12, { f: 500, to: 260, q: 1.4, a: 0.03 });
      for (let i = 0; i < 6; i++) A.nz(d, t + i * 0.07 * (1 + i * 0.14), 0.012, 0.18, { f: 1900, q: 2 });
      break;
    case 'squeak':
      A.osc(d, t, 880 * r, 0.16, 0.12, { to: 1320 * r, w: 'triangle', a: 0.02 });
      A.osc(d, t + 0.17, 1240 * r, 0.12, 0.09, { to: 820 * r, w: 'triangle', a: 0.02 });
      break;
    case 'pull':
      A.nz(d, t, 0.2, 0.2, { f: 2400, to: 3800, q: 1.2, a: 0.02 });
      break;
    case 'whoop':
      A.osc(d, t, 300 * r, 0.7, 0.16, { to: 900 * r, a: 0.05 });
      break;
    case 'chatter':
      for (let i = 0; i < 26; i++) A.nz(d, t + i * 0.055 + R() * 0.01, 0.018, 0.4, { f: 2400 + R() * 500, q: 2 });
      break;
    case 'windup':
      for (let i = 0; i < 12; i++) A.nz(d, t + i * 0.06, 0.016, 0.34, { f: 1500 + i * 40, q: 2.2 });
      break;
    case 'plink':
      A.osc(d, t, 1046 * r, 0.7, 0.24, { w: 'triangle' });
      A.osc(d, t, 3140 * r, 0.22, 0.07);
      A.nz(d, t, 0.01, 0.16, { f: 4200, q: 2 });
      break;
    case 'honk':
      A.osc(d, t, 372 * r, 0.17, 0.3, { to: 330 * r, w: 'sawtooth', a: 0.012, hold: true });
      A.osc(d, t, 745 * r, 0.17, 0.12, { to: 640 * r, w: 'square', a: 0.012, hold: true });
      A.osc(d, t + 0.22, 400 * r, 0.24, 0.32, { to: 292 * r, w: 'sawtooth', a: 0.014, hold: true });
      A.nz(d, t + 0.22, 0.2, 0.08, { f: 1300, q: 2, a: 0.02 });
      break;
    case 'clip':
      A.nz(d, t, 0.03, 0.22, { f: 3400, to: 5200, q: 1.6 });
      break;
  }
}
// ---- an afternoon in a shop
/** is the test player at work, or is the scene being skipped? Then nothing here takes any time */
export const quick = (s: Dir) => s.fast || s.skipping;
/** a remark, by who is being played. `any` is for everybody who has none of their own */
export type Voice = Record<string, string>;
export interface LifeO {
  /** ids of prompts the scene looks after itself: `['reel.photo']` */
  skip?: string[];
}
/** what has been said in this scene about things in shops. Nobody makes the same remark twice */
const heard = new WeakMap<Dir, Set<string>>();
/** everything there is to touch in one shop on one afternoon, so that it can all be taken away again */
export class Life {
  gone = false;
  private offs: (() => void)[] = [];
  private skip: Set<string>;
  constructor(
    readonly s: Dir,
    readonly S: Shop,
    o: LifeO = {},
  ) {
    this.skip = new Set(o.skip);
    this.people();
  }
  /** whoever is being played */
  get me() {
    return E.player.a?.id ?? '';
  }
  /** what they would say. Moose has no opinion */
  words(l: Voice) {
    return this.me === 'moose' ? '' : (l[this.me] ?? l.any ?? '');
  }
  /** a prompt. Its whole id is `<shop>.<id>` */
  side(id: string, at: Parameters<Dir['side']>[0], label: string, f: () => Promise<void> | void, o: Parameters<Dir['side']>[3] = {}) {
    id = this.S.id + '.' + id;
    if (!this.skip.has(id)) this.offs.push(this.s.side(at, label, f, { again: true, ...o, id }));
  }
  /** a prompt that asks for something else the next time. The answer asks it again: for when the thing has changed on its own */
  turns(id: string, at: Parameters<Dir['side']>[0], r: number, label: () => string, f: () => Promise<void> | void) {
    id = this.S.id + '.' + id;
    if (this.skip.has(id)) return () => {};
    let off = () => {},
      busy = false;
    const arm = () => {
      off();
      if (this.gone) return;
      off = this.s.side(
        at,
        label(),
        async () => {
          busy = true;
          await f();
          busy = false;
          /* its place is free one breath later */
          this.s.bg(this.s.wait(0.02).then(arm));
        },
        { r, id },
      );
    };
    arm();
    this.offs.push(() => off());
    return () => busy || arm();
  }
  hook(f: (dt: number) => void) {
    const w = this.s.w;
    this.offs.push(this.s.hook((dt) => this.s.w === w && f(dt)));
  }
  onOff(f: () => void) {
    this.offs.push(f);
  }
  /** a remark by whoever is being played, once in a scene. It waits while the story is talking, and is dropped if that takes too long */
  async say(l: Voice, o: Parameters<Dir['say']>[2] = {}) {
    const t = this.words(l),
      s = this.s;
    if (quick(s) || !t) return;
    const old = heard.get(s) ?? new Set<string>();
    heard.set(s, old);
    if (!old.has(t)) await s.say(this.me, t, { pri: 1, ...o, start: () => old.add(t) });
  }
  /** has it been said already? */
  said(l: Voice) {
    return !!heard.get(this.s)?.has(this.words(l));
  }
  off() {
    this.gone = true;
    for (const f of this.offs.splice(0)) f();
  }
  /**
   * People come before things. While somebody in here has something new to tell you and you are looking at them, everything of the shop's waits;
   * once they have said it, the counter in front of them is a counter again
   */
  private people() {
    const { s, S } = this,
      off = new Set<Inter>(),
      to = V();
    this.hook(() => {
      const P = E.player,
        first =
          s.w.here?.n === S.id &&
          minds(s).all.some((m) => {
            if (!m.it.on || !(m.n < (m.says.talks?.length ?? 0) || m.b < [m.says.after ?? []].flat().length)) return false;
            to.subVectors(m.a.pos, P.pos).setY(0);
            return to.length() <= m.it.r && to.normalize().dot(V(Math.sin(P.cy), 0, Math.cos(P.cy))) > 0.9;
          });
      if (first)
        for (const n of s.w.inter)
          if (n.on && n.id.startsWith(S.id + '.')) {
            n.on = false;
            off.add(n);
          }
      if (first || !off.size) return;
      for (const n of off) n.on = true;
      off.clear();
    });
    this.onOff(() => off.forEach((n) => (n.on = true)));
  }
}
/** where a point of the shop is, for a prompt */
export const where = (S: Shop, x: number, y: number, z: number): [number, number, number] => {
  const p = S.at(x, y, z);
  return [p.x, p.y, p.z];
};
/** how far the player is from a point of the shop, on the floor */
export const away = (S: Shop, x: number, z: number) => {
  const p = S.at(x, 0, z);
  return Math.hypot(E.player.pos.x - p.x, E.player.pos.z - p.z);
};
// ---- what a room needs before there is anything in it
/** a floor with worn places in it: `f` gives how light the spot x, z is (1 = as new) */
export function worn(
  b: Builder,
  S: Shop,
  m: THREE.Material,
  col: string,
  f: (x: number, z: number) => number,
  n = 0.42,
  alt?: (x: number, z: number) => string,
) {
  const X = S.W / 2 - 0.22,
    Z = S.D - 0.22,
    nu = Math.ceil((X * 2) / n),
    nv = Math.ceil(Z / n);
  b.use(m, col);
  if (alt) {
    const c = new THREE.Color();
    const t = 1 / ((m as any).tile || 1);
    const ix: number[][] = [];
    for (let j = 0; j <= nv; j++) {
      ix.push([]);
      for (let i = 0; i <= nu; i++) {
        const x = -X + (i / nu) * X * 2,
          z = -Z + (j / nv) * Z;
        b.tint.copy(c.set(alt(x, z))).multiplyScalar(f(x, z));
        ix[j].push(b.v(x, 0.017, z, 0, 1, 0, x * t, z * t));
      }
    }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        b.tri(ix[j][i], ix[j + 1][i], ix[j + 1][i + 1]);
        b.tri(ix[j][i], ix[j + 1][i + 1], ix[j][i + 1]);
      }
    b.col(col);
    return;
  }
  b.surf(nu, nv, (u, v) => [-X + u * X * 2, 0.017, -v * Z], { us: X * 2, vs: Z, shade: (u, v) => f(-X + u * X * 2, -v * Z) });
}
/** a floor of single tiles, `n` metres wide or a little less. `f` says what color each one is. `edge`: the row along the walls */
export function checks(b: Builder, S: Shop, n: number, f: (i: number, j: number, x: number, z: number, edge: boolean) => THREE.Color, y = 0.017) {
  const X = S.W / 2 - 0.22,
    Z = S.D - 0.22,
    nu = Math.ceil((X * 2) / n),
    nv = Math.ceil(Z / n),
    u = (X * 2) / nu,
    v = Z / nv;
  b.use(mat(null, { rough: 0.42, key: 'checks' }));
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const x = -X + i * u,
        z = -j * v;
      b.tint.copy(f(i, j, x + u / 2, z - v / 2, !i || !j || i === nu - 1 || j === nv - 1));
      b.quad([x, y, z], [x + u, y, z], [x + u, y, z - v], [x, y, z - v]);
    }
  b.col('#ffffff');
}
/** how worn it is near a line from a to b: 0 far away, 1 on it */
export const path = (x: number, z: number, a: [number, number], b: [number, number], r = 0.6) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))),
    d = Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k) / r;
  return Math.max(0, 1 - d * d);
};
/** a street door one can see through: the shell's own is a slab with a picture of glass on it */
export function glaze(S: Shop, col: string, o: { push?: string; kick?: string } = {}) {
  const d = S.door,
    b = new Builder(null),
    W = 1.0,
    H = 2.15,
    m = mat(null, { rough: 0.62, key: 'wpaint' });
  b.use(m, col);
  for (const x of [0.055, W - 0.055]) b.box(x, 0, 0, 0.11, H, 0.045);
  b.box(W / 2, 0, 0, W - 0.22, 0.3, 0.045);
  b.box(W / 2, H - 0.13, 0, W - 0.22, 0.13, 0.045);
  b.box(W / 2, 0.98, 0, W - 0.22, 0.07, 0.045);
  b.use(mat(null, { rough: 0.2, metal: 0.95 }), o.kick ?? '#c9a85a');
  for (const s of [1, -1]) {
    b.box(W / 2, 0.05, s * 0.024, W * 0.84, 0.2, 0.004);
    b.bar(0.14, 1.015, s * 0.07, W - 0.14, 1.015, s * 0.07, 0.014, 8);
    for (const x of [0.16, W - 0.16]) b.bar(x, 1.015, s * 0.02, x, 1.015, s * 0.07, 0.011, 6);
  }
  const g = b.build(),
    q = new Builder(null);
  q.cast = false;
  q.use(mat(null, { rough: 0.05, metal: 0.1, transparent: true, opacity: 0.16, env: 2.4, key: 'shellglass' + false }), '#c4d4d4');
  q.pic(W / 2, 1.535, 0, W - 0.22, 0.97);
  q.pic(W / 2, 0.64, 0, W - 0.22, 0.68);
  const h = q.build();
  d.h.clear();
  d.h.add(g, h);
  d.h.traverse((c) => (c.matrixAutoUpdate = true));
}
/** what is seen through the window from too far away for the real thing: a painter, w x h, `lit` when there is light inside. Straight after `shop` */
export function view(w: World, S: Shop, key: string, f: (g: G, w: number, h: number, lit: boolean) => void, z = -0.55) {
  const a = S.room.alt!,
    cs = [...a.children] as THREE.Mesh[];
  /* every pane shows its own piece of one wide picture */
  const spans = cs.map((c) => {
    const p = S.at(0, 0, 0),
      k = Math.cos(S.yaw(0));
    return {
      c,
      x: (c.position.x - p.x) * k,
      w: (c.geometry as THREE.PlaneGeometry).parameters.width,
      h: (c.geometry as THREE.PlaneGeometry).parameters.height,
    };
  });
  const L = Math.min(...spans.map((s) => s.x - s.w / 2)),
    R = Math.max(...spans.map((s) => s.x + s.w / 2)),
    H = Math.max(...spans.map((s) => s.h)),
    m = cardMat(key, S.lit, (R - L) / H, f);
  const door = S.at(0, 0, z).z;
  for (const s of spans) {
    const u = (s.c.geometry as THREE.PlaneGeometry).attributes.uv as THREE.BufferAttribute,
      a0 = (s.x - s.w / 2 - L) / (R - L),
      a1 = (s.x + s.w / 2 - L) / (R - L);
    for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) > 0.5 ? a1 : a0);
    s.c.material = m;
    s.c.position.z = door;
  }
  if (w.obj.asleep) woken(w, (on) => spans.forEach((s) => (s.c.material = on ? cardMat(key, true, (R - L) / H, f) : m)));
}
/** in the last night everything in here is dark until the sign over the door comes on. `f` is told. Only from inside a shop's own builder */
export function woken(w: World, f: (on: boolean) => void) {
  if (!w.obj.asleep) return;
  const sign = w.obj.fronts.at(-1).light as LightDef;
  let was = false;
  w.ups.push(() => sign.on !== was && f((was = sign.on)));
}
const cards = new Map<string, THREE.Material>();
const cardMat = (key: string, lit: boolean, r: number, f: (g: G, w: number, h: number, lit: boolean) => void) => {
  const k = key + lit;
  let m = cards.get(k);
  if (!m) {
    const [c, g] = canvas(Math.round(256 * r), 256);
    f(g, c.width, c.height, lit);
    const t = canvasTex(c);
    m = lit ? glow('#ffffff', 0.85, { map: t }) : mat(null, { map: t, rough: 0.9, color: '#8c8478', vc: false, key: 'view' + k });
    cards.set(k, m);
  }
  return m;
};
