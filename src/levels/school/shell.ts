// Walls, floors and ceilings for buildings with straight corners. Everything lands in the level's own builder, so a whole floor
// of a building costs a handful of draw calls. Walls are a little darker where they meet the floor and the ceiling.
import * as THREE from 'three';
import type { World } from '../../core/world';
import { E } from '../../core/engine';
import { mat } from '../../gfx/materials';
import { clamp, damp, PI, smooth } from '../../core/util';
import { Builder } from '../../gfx/builder';
import type { Col } from '../../core/phys';
import * as N from '../../kit/int';
/** what one side of a wall is covered with */
export interface Skin {
  c: string;
  m?: THREE.Material;
  /** the lower part, up to `lh` */
  low?: string;
  lm?: THREE.Material;
  lh?: number;
  /** colour of the strip between the two */
  cap?: string;
  /** colour of the skirting; null for none */
  base?: string | null;
}
export interface Hole {
  /** where its middle is, in world coordinates along the wall */
  at: number;
  w: number;
  /** door: open down to the floor, with a frame. gap: the same without. win: a window with bars and a pane. hatch: a frame, no pane */
  k?: 'door' | 'gap' | 'win' | 'hatch';
  y0?: number;
  y1?: number;
  /** panes across and up */
  grid?: [number, number];
  trim?: string;
  bars?: string;
  /** nobody walks or looks through (default for windows) */
  shut?: boolean;
  /** depth of the board under it, on the front and the back */
  sill?: [number, number];
}
export const paint = () => mat(null, { rough: 0.55, key: 'ipaint' });
export const pane = () => mat(null, { rough: 0.04, metal: 0.2, transparent: true, opacity: 0.2, env: 2.2, key: 'iglass' });
export class Shell {
  /** height of the ceiling */
  constructor(
    public w: World,
    public H: number,
    public t = 0.16,
  ) {}
  /** a wall that runs west to east at depth z. `n`: the side that looks north, `s`: the side that looks south */
  ew(z: number, x0: number, x1: number, n: Skin | null, s: Skin | null, holes: Hole[] = [], o: { h?: number; y?: number; t?: number } = {}) {
    this.run(x0, z, 0, x1 - x0, s, n, holes, (a) => a - x0, o);
    return this;
  }
  /** a wall that runs north to south at x. `w`: the side that looks west, `e`: the side that looks east */
  ns(x: number, z0: number, z1: number, w: Skin | null, e: Skin | null, holes: Hole[] = [], o: { h?: number; y?: number; t?: number } = {}) {
    this.run(x, z0, -PI / 2, z1 - z0, w, e, holes, (a) => a - z0, o);
    return this;
  }
  private run(
    x: number,
    z: number,
    yaw: number,
    L: number,
    F: Skin | null,
    K: Skin | null,
    holes: Hole[],
    along: (a: number) => number,
    o: { h?: number; y?: number; t?: number },
  ) {
    const b = this.w.b,
      H = o.h ?? this.H,
      t = o.t ?? this.t;
    b.push()
      .t(x, o.y ?? 0, z)
      .ry(yaw);
    const shade = (y: number) => (0.8 + 0.2 * smooth(0, 0.5, y)) * (1 - 0.13 * smooth(H - 0.45, H, y)),
      face = (sk: Skin, s: number, u0: number, u1: number, y0: number, y1: number) => {
        const lh = sk.low ? (sk.lh ?? 1.32) : 0,
          part = (m: THREE.Material, c: string, a: number, d: number) => {
            if (d - a < 0.002) return;
            b.use(m, c);
            const T = (m as any).tile || 1,
              ys = [a, ...[0.5, H - 0.45].filter((q) => q > a + 0.02 && q < d - 0.02), d],
              q: number[] = [];
            for (const y of ys) for (const u of s > 0 ? [u0, u1] : [u1, u0]) q.push(b.v(u, y, (s * t) / 2, 0, 0, s, (u + x) / T, y / T, shade(y)));
            for (let i = 0; i + 1 < ys.length; i++) {
              const j = i * 2;
              b.tri(q[j], q[j + 1], q[j + 3]);
              b.tri(q[j], q[j + 3], q[j + 2]);
            }
          };
        if (lh) part(sk.lm || paint(), sk.low!, y0, Math.min(y1, lh));
        part(sk.m || mat('plaster'), sk.c, Math.max(y0, lh), y1);
        const c = (u0 + u1) / 2,
          W = u1 - u0;
        if (lh && y0 < lh && y1 > lh && sk.cap) {
          b.use(paint(), sk.cap);
          b.box(c, lh - 0.02, s * (t / 2 + 0.008), W, 0.045, 0.016);
        }
        if (y0 === 0 && sk.base !== null) {
          b.use(paint(), sk.base || '#3a332c');
          b.box(c, 0, s * (t / 2 + 0.007), W, 0.12, 0.014);
        }
      },
      seg = (u0: number, u1: number, y0: number, y1: number) => {
        if (u1 - u0 < 0.004 || y1 - y0 < 0.004) return;
        if (F) face(F, 1, u0, u1, y0, y1);
        if (K) face(K, -1, u0, u1, y0, y1);
        b.solid((u0 + u1) / 2, y0, 0, u1 - u0, y1 - y0, t);
      };
    let u = 0;
    for (const h of holes.slice().sort((p, q) => p.at - q.at)) {
      const win = h.k === 'win',
        y0 = h.y0 ?? (win ? 0.92 : 0),
        y1 = h.y1 ?? 2.1,
        m = along(h.at),
        a = m - h.w / 2,
        c = m + h.w / 2,
        tr = h.trim || '#d8ceb4';
      seg(u, a, 0, H);
      seg(a, c, y1, H);
      if (y0 > 0) seg(a, c, 0, y0);
      u = c;
      /* the thickness of the wall */
      b.use(paint(), tr);
      const q = t / 2;
      b.quad([a, y0, q], [a, y0, -q], [a, y1, -q], [a, y1, q]);
      b.quad([c, y0, -q], [c, y0, q], [c, y1, q], [c, y1, -q]);
      b.quad([a, y1, q], [a, y1, -q], [c, y1, -q], [c, y1, q]);
      if (y0 > 0) b.quad([a, y0, q], [c, y0, q], [c, y0, -q], [a, y0, -q]);
      if (h.k !== 'gap')
        for (const s of [1, -1]) {
          if (!(s > 0 ? F : K)) continue;
          const Z = s * (q + 0.011);
          b.box(m, y1, Z, h.w + 0.18, 0.09, 0.028);
          b.box(a - 0.045, y0, Z, 0.09, y1 - y0, 0.028);
          b.box(c + 0.045, y0, Z, 0.09, y1 - y0, 0.028);
          if (y0 > 0) {
            const d = h.sill?.[s > 0 ? 0 : 1] ?? 0.1;
            b.box(m, y0 - 0.045, s * (q + d / 2), h.w + 0.22, 0.045, d, { r: 0.006 });
          }
        }
      if (win) {
        const [gx, gy] = h.grid || [2, 2];
        b.use(paint(), h.bars || '#8f978e');
        for (let i = 0; i <= gx; i++) b.box(a + 0.02 + ((h.w - 0.04) * i) / gx, y0, 0, i % gx ? 0.026 : 0.04, y1 - y0, i % gx ? 0.035 : 0.05);
        for (let i = 0; i <= gy; i++) b.box(m, y0 + ((y1 - y0 - 0.03) * i) / gy, 0, h.w, 0.03, i % gy ? 0.035 : 0.05);
        const k = b.cast;
        b.cast = false;
        b.use(pane(), '#9ab4c0');
        b.pic(m, (y0 + y1) / 2, 0.004, h.w, y1 - y0);
        b.quad([c, y0, -0.004], [a, y0, -0.004], [a, y1, -0.004], [c, y1, -0.004]);
        b.cast = k;
      }
      if (h.shut ?? win) b.solid(m, y0, 0, h.w, y1 - y0, t);
    }
    seg(u, L, 0, H);
    b.pop();
  }
  floor(x0: number, z0: number, x1: number, z1: number, m: THREE.Material, c = '#ffffff', y = 0, solid = true) {
    const b = this.w.b,
      k = b.cast;
    b.cast = false;
    N.floor(this.w, x0, z0, x1, z1, y, m, c, solid);
    b.cast = k;
    return this;
  }
  /** `cam`: the camera bumps into it */
  ceil(x0: number, z0: number, x1: number, z1: number, m: THREE.Material = mat('ceiling'), c = '#ffffff', y = this.H) {
    N.ceil(this.w, x0, z0, x1, z1, y, m, c);
    return this;
  }
}
/**
 * all self-opening doors of a level. Whoever looks for a way there goes through them, also while they are shut. And while one stands open its
 * leaf is in the way of the camera (which would otherwise look at a board from behind), but of nobody else: people could be caught behind it
 */
const selfs = new WeakMap<object, SelfDoor[]>();
function ways(w: World, d: SelfDoor) {
  const P = w.phys,
    was = selfs.get(P);
  if (was) return void was.push(d);
  const l = [d],
    path = P.path,
    ray = P.ray;
  selfs.set(P, l);
  P.path = (...a) => {
    const shut = l.filter((q) => q.auto && !q.col.off);
    for (const q of shut) q.col.off = true;
    try {
      return path.apply(P, a);
    } finally {
      for (const q of shut) q.col.off = false;
    }
  };
  P.ray = (from, dir, max, cam) => {
    if (!cam) return ray.call(P, from, dir, max);
    for (const q of l) q.board.off = !!q.col.nocam || q.a < 1.2;
    try {
      return ray.call(P, from, dir, max, true);
    } finally {
      for (const q of l) q.board.off = true;
    }
  };
}
/**
 * A door that opens by itself when somebody comes near and shuts behind them, so that nobody ever stops at one. Same calls as the door in
 * kit/int (open, close, snap, col, onSnd). Hinge at its own left as you look along +z, wall along its x
 */
export class SelfDoor {
  g = new THREE.Group();
  leaf = new THREE.Group();
  a = 0;
  t = 0;
  col: Col;
  /** where the leaf stands when it is open. Only the camera ever meets it */
  board: Col;
  /** opens for people. Switch it off to keep it as it is */
  auto = true;
  /** who counts, besides the player. Default: everybody in the level */
  who: (() => { pos: THREE.Vector3 }[]) | null = null;
  onSnd: ((open: boolean) => void) | null = null;
  p: THREE.Vector3;
  mid: THREE.Vector3;
  private n = 0;
  constructor(
    public w: World,
    x: number,
    y: number,
    z: number,
    yaw: number,
    public o: { w?: number; h?: number; dir?: number; near?: number; paint: (b: Builder, W: number, H: number) => void; cast?: boolean },
  ) {
    const W = o.w ?? 0.92,
      H = o.h ?? 2.08,
      b = new Builder();
    o.paint(b, W, H);
    const m = b.build();
    m.traverse((q: any) => {
      if (q.isMesh) {
        q.castShadow = q.castShadow && !!o.cast;
        q.matrixAutoUpdate = true;
      }
    });
    this.leaf.position.x = -W / 2;
    this.leaf.add(m);
    this.g.add(this.leaf);
    this.g.position.set(x, y, z);
    this.g.rotation.y = yaw;
    w.scene.add(this.g);
    this.p = this.mid = new THREE.Vector3(x, y + 1, z);
    this.col = w.phys.box(x, z, W, 0.1, y, y + H, yaw);
    const T = yaw + 1.65 * (o.dir ?? 1);
    this.board = w.phys.box(x + ((Math.cos(T) - Math.cos(yaw)) * W) / 2, z - ((Math.sin(T) - Math.sin(yaw)) * W) / 2, W, 0.05, y, y + H, T, {
      off: true,
    });
    ways(w, this);
    w.ups.push((dt) => {
      if (this.auto && this.n-- < 0) {
        this.n = 5;
        this.look();
      }
      if (Math.abs(this.a - this.t) < 1e-4) return;
      this.a = damp(this.a, this.t, this.t ? 6 : 3.2, dt);
      this.leaf.rotation.y = this.a * (o.dir ?? 1);
    });
  }
  /**
   * somebody at the door? Whoever is being played counts also while the camera is so close that nobody draws them, or it would shut in their face.
   * And behind them it stays open until the camera is out of its way as well
   */
  private look() {
    const near = this.o.near ?? 1.25,
      me = E.player?.a;
    for (const a of this.who ? this.who() : this.w.actors) {
      const q = a.pos || a.root?.position,
        R = near + (!this.t ? 0 : a === me ? 1.7 : 0.35);
      if (q && (a === me || a.root?.visible !== false) && Math.abs(q.y - this.g.position.y) < 1.2 && Math.hypot(q.x - this.p.x, q.z - this.p.z) < R) {
        if (!this.t) this.open();
        return;
      }
    }
    if (this.t) this.close();
  }
  open(k = 1.65) {
    if (!this.t) this.onSnd?.(true);
    this.t = k;
    this.col.off = true;
    return this;
  }
  close() {
    if (this.t) this.onSnd?.(false);
    this.t = 0;
    this.col.off = false;
    return this;
  }
  snap(k = 1.65) {
    this.open(k);
    this.a = k;
    this.leaf.rotation.y = k * (this.o.dir ?? 1);
    return this;
  }
  get isOpen() {
    return this.a > 0.4;
  }
}
export { clamp };
