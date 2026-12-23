// Doors. A plain `new Door(w, x, y, z, yaw)` is moved by the scene (`open`, `close`, `snap`). With `use: true` it is everybody's:
// the player gets Open and Close as a prompt or leans on it, people on their way open it and shut it behind them, and the Lamplighter
// has to stop in front of it for two seconds. That is long enough to get into a wardrobe.
import * as THREE from 'three';
import { Builder } from '../gfx/builder';
import { mat } from '../gfx/materials';
import { A } from '../core/audio';
import { E } from '../core/engine';
import { clamp, damp, V } from '../core/util';
import type { World } from '../core/world';
import type { Col } from '../core/phys';
import { ch, shade, wood } from './base';
export type DoorKind = 'wood' | 'heavy' | 'metal' | 'glass' | 'screen' | 'sauna';
export interface DoorO {
  w?: number;
  h?: number;
  col?: string;
  glass?: boolean;
  metal?: boolean;
  /** which way it swings: 1 = its free edge goes to its own -z. With `use` and no `dir` it swings away from whoever opens it */
  dir?: number;
  window?: boolean;
  /** anybody may open it */
  use?: boolean;
  /** what it is made of, for the sound. Guessed from `metal` and `glass` when it is not given */
  kind?: DoorKind;
  /** a pane you can see through. It is what `glass` means on a door with `use`; a door without it keeps its blind plate, because the room behind may not be drawn */
  pane?: boolean;
  /** it has a spring and shuts by itself */
  spring?: boolean;
  /** rattles, but does not open, until `d.locked = false` */
  locked?: boolean;
  /** how long it holds up the thing with the lamp, in seconds */
  hold?: number;
}
/** a door that swings. hinge at local -x edge */
export class Door {
  g = new THREE.Group();
  a = 0;
  t = 0;
  col: Col | undefined;
  w: World;
  p: THREE.Vector3;
  mid: THREE.Vector3;
  snd = true;
  onSnd: ((open: boolean) => void) | null = null;
  h: THREE.Group;
  dir: number;
  kind: DoorKind;
  locked: boolean;
  /** anybody may open it */
  free: boolean;
  /** seconds the thing with the lamp has been standing at it */
  held = 0;
  constructor(
    w: World,
    x: number,
    y: number,
    z: number,
    readonly yaw: number,
    readonly o: DoorO = {},
  ) {
    this.w = w;
    this.kind = o.kind || (o.metal ? 'metal' : o.glass ? 'glass' : 'wood');
    this.locked = !!o.locked;
    this.free = !!o.use;
    const W = this.W,
      H = o.h ?? 2.03,
      b = new Builder(),
      pane = o.pane ?? (!!o.glass && !!o.use);
    if (o.metal) {
      b.use(mat('metal', { rough: 0.8 }), o.col || '#5a6a66');
      b.box(W / 2, 0, 0, W, H, 0.055);
      b.use(ch(), '#a8aaa4');
      b.box(W / 2, 0.05, 0.03, W * 0.86, 0.24, 0.006);
      b.box(W / 2, 0.05, -0.03, W * 0.86, 0.24, 0.006);
      if (o.window) {
        b.use(mat(null, { rough: 0.1, env: 2 }), '#1a2422');
        for (const s of [1, -1]) b.box(W * 0.62, 1.35, s * 0.029, 0.2, 0.42, 0.004);
      }
    } else if (this.kind === 'sauna') {
      /* boards, two battens and a handle of wood, because brass would burn you */
      b.use(wood({ bump: 0.5 }), o.col || '#d8b07a');
      const n = 6;
      for (let i = 0; i < n; i++) b.box((W / n) * (i + 0.5), 0, 0, W / n - 0.006, H, 0.035);
      b.col(shade(o.col || '#d8b07a', 0.84));
      for (const s of [1, -1]) for (const q of [0.28, 1.55]) b.box(W / 2, q, s * 0.026, W * 0.94, 0.11, 0.018, { r: 0.004 });
      b.col('#a8743c');
      for (const s of [1, -1]) {
        b.box(W * 0.9, 0.86, s * 0.075, 0.035, 0.3, 0.03, { r: 0.012 });
        for (const q of [0.89, 1.1]) b.box(W * 0.9, q, s * 0.045, 0.028, 0.03, 0.05);
      }
    } else if (pane) {
      /* stiles and rails round a hole, and glass in the hole */
      const st = 0.125,
        y0 = o.kind === 'screen' ? 0.34 : 0.98,
        y1 = H - 0.15;
      b.use(wood({ bump: 0.5 }), o.col || '#b88a5c');
      b.box(st / 2, 0, 0, st, H, 0.04);
      b.box(W - st / 2, 0, 0, st, H, 0.04);
      b.box(W / 2, y1, 0, W - st * 2, H - y1, 0.04);
      b.box(W / 2, 0, 0, W - st * 2, y0, 0.04);
      if (o.kind !== 'screen') {
        for (const s of [1, -1]) {
          b.box(W / 2, y0 - 0.015, s * 0.026, W - st * 2 + 0.03, 0.022, 0.014);
          for (const q of [0.31, 0.69]) b.box(q * W, 0.17, s * 0.02, 0.27 * W, 0.62, 0.007);
        }
        b.box(W / 2, y0, 0, 0.022, y1 - y0, 0.026);
        b.box(W / 2, (y0 + y1) / 2 - 0.011, 0, W - st * 2, 0.022, 0.026);
      }
      b.cast = false;
      if (o.kind === 'screen') b.use(mat(null, { rough: 0.9, transparent: true, opacity: 0.45, side: THREE.DoubleSide, key: 'mesh' }), '#3a4240');
      else b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.22, env: 2, key: 'dpane' }), '#a8b8b0');
      b.pic(W / 2, (y0 + y1) / 2, 0.002, W - st * 2, y1 - y0);
      if (o.kind !== 'screen') b.quad([W - st, y0, -0.002], [st, y0, -0.002], [st, y1, -0.002], [W - st, y1, -0.002]);
      b.cast = true;
    } else {
      b.use(wood({ bump: 0.5 }), o.col || '#b88a5c');
      b.box(W / 2, 0, 0, W, H, 0.04);
      b.col(shade(o.col || '#b88a5c', 0.7));
      for (const s of [1, -1])
        for (const [u, v, pw, ph] of [
          [0.29, 0.18, 0.3, 0.6],
          [0.71, 0.18, 0.3, 0.6],
          ...(o.glass
            ? []
            : [
                [0.29, 0.92, 0.3, 0.94],
                [0.71, 0.92, 0.3, 0.94],
              ]),
        ])
          b.box(u * W, v, s * 0.02, pw * W, ph, 0.007);
      if (o.glass) {
        b.use(mat(null, { rough: 0.06, transparent: true, opacity: 0.35, env: 2, key: 'dglass' }), '#a8b8b0');
        for (const s of [1, -1]) b.box(W / 2, 1.0, s * 0.021, W * 0.66, 0.85, 0.003);
      }
    }
    if (this.kind !== 'sauna') {
      b.use(ch(), '#c9a85a');
      for (const s of [1, -1]) b.sphere(W * 0.92, 1.0, s * 0.055, 0.03, 0.03, 0.03, 10, 7);
    }
    const m = b.build();
    this.h = new THREE.Group();
    this.h.position.set(-W / 2, 0, 0);
    this.h.add(m);
    this.g.add(this.h);
    this.g.position.set(x, y, z);
    this.g.rotation.y = yaw;
    m.traverse((q: any) => {
      if (q.isMesh) {
        /* the knob is too small to be worth two more draw calls */
        q.castShadow = !(q.material as THREE.Material).transparent && (q.material as THREE.MeshStandardMaterial).metalness < 0.9;
        q.receiveShadow = true;
        q.matrixAutoUpdate = true;
      }
    });
    w.scene.add(this.g);
    this.p = V(x, y + 1, z);
    this.mid = this.p;
    this.col = w.phys.box(x, z, W, 0.12, y, y + H, yaw) as any;
    this.dir = o.dir ?? 1;
    w.ups.push((dt) => {
      if (this.free) this.service(dt);
      this.a = damp(this.a, this.t, this.rush, dt);
      this.h.rotation.y = this.a * this.dir + this.shake;
    });
    if (this.free) {
      this.prompt();
      list(w).push(this);
    }
  }
  private get W() {
    return this.o.w ?? 0.88;
  }
  open(k = 1.6) {
    if (!this.t) this.onSnd?.(true);
    this.t = k;
    if (this.col) this.col.off = true;
    return this;
  }
  close() {
    if (this.t) this.onSnd?.(false);
    this.t = 0;
    if (this.col) this.col.off = false;
    return this;
  }
  snap(k = 1.6) {
    this.open(k);
    this.a = k;
    return this;
  }
  // ---------- for everybody
  private rush = 5;
  private shake = 0;
  private lean = 0;
  private open_: { by: 'player' | 'other'; t: number } | null = null;
  private stay: THREE.Vector3 | null = null;
  private n = 0;
  /** where p is, seen from the door: x along it, z in front of it */
  private rel(p: THREE.Vector3) {
    const dx = p.x - this.g.position.x,
      dz = p.z - this.g.position.z,
      c = Math.cos(this.yaw),
      s = Math.sin(this.yaw);
    return { x: dx * c - dz * s, z: dx * s + dz * c, y: p.y - this.g.position.y };
  }
  private id = 'door ' + ++count;
  private prompt() {
    this.w.use(this.id, this.g.position.clone().setY(this.g.position.y + 1.05), 'Open', () => this.hand(), { r: 1.35 });
  }
  /** somebody puts a hand on it: the player, unless you say where they stand */
  hand(from: THREE.Vector3 = E.player.pos, by: 'player' | 'other' = 'player') {
    if (this.locked && !this.t) return this.rattle();
    if (this.t) {
      if (this.blocked()) return;
      this.close();
      if (!this.onSnd) this.voice(false);
      this.open_ = null;
    } else {
      if (this.o.dir === undefined) this.dir = this.rel(from).z >= 0 ? 1 : -1;
      this.rush = by === 'player' ? 5 : 4;
      this.open(1.62);
      if (!this.onSnd) this.voice(true);
      this.open_ = { by, t: 0 };
    }
  }
  rattle() {
    this.lean = 0;
    this.n = 0.45;
    this.sound('rattle');
  }
  private blocked() {
    const all: { pos: THREE.Vector3 }[] = [...this.w.actors];
    if (E.world === this.w && E.player.a) all.push(E.player);
    return all.some((a) => {
      const q = this.rel(a.pos);
      return Math.abs(q.x) < this.W / 2 + 0.25 && Math.abs(q.z) < 0.42 && Math.abs(q.y) < 1.2;
    });
  }
  private service(dt: number) {
    const w = this.w,
      P = E.player;
    this.n = Math.max(0, this.n - dt);
    this.shake = this.n > 0 ? 0.02 * Math.sin(E.t * 57) * Math.min(1, this.n * 4) : 0;
    /* the prompt: says what will happen, and steps back when the story wants something in the same place */
    const it = w.inter.find((i) => i.id === this.id);
    if (it && P.a && E.world === w) {
      it.label = this.t ? 'Close' : 'Open';
      const d = Math.hypot(it.p.x - P.pos.x, it.p.z - P.pos.z);
      it.on = !w.inter.some((o) => {
        if (o === it || !o.on || o.id.startsWith('door ')) return false;
        const q = o.obj ? o.obj.getWorldPosition(tmp) : o.p,
          e = Math.hypot(q.x - P.pos.x, q.z - P.pos.z);
        return e < o.r && Math.abs(q.y - P.pos.y - 0.9) < 1.9 && e < d + (o.id.startsWith('side') ? 0 : 0.8);
      });
      /* walk against a closed door and it opens: nobody should have to look for a button with their arms full */
      if (!this.t && P.mode === 'foot' && !E.cine && !P.hidden) {
        const q = this.rel(P.pos),
          near = Math.abs(q.x) < this.W / 2 - 0.05 && Math.abs(q.z) < 0.62 && Math.abs(q.y) < 1.2,
          i = E.input;
        let push = 0;
        if (near) {
          /* which way the stick points, in the door's own terms */
          const mx = i.mx,
            my = i.my,
            fx = Math.sin(P.cy) * my - Math.cos(P.cy) * mx,
            fz = Math.cos(P.cy) * my + Math.sin(P.cy) * mx,
            ln = Math.hypot(fx, fz),
            into = -(fx * Math.sin(this.yaw) + fz * Math.cos(this.yaw)) * Math.sign(q.z);
          push = ln > 0.3 && into / ln > 0.75 ? 1 : 0;
        }
        this.lean = push ? this.lean + dt : 0;
        if (this.lean > 0.38) {
          this.lean = 0;
          this.locked ? this.rattle() : this.hand();
        }
      }
    }
    /* people on their way somewhere */
    if (!this.t && !this.locked)
      for (const a of w.actors) {
        if (!a.path?.length || a === P.a) continue;
        const q = this.rel(a.pos);
        if (Math.abs(q.z) > 1.0 || Math.abs(q.x) > this.W / 2 + 0.5 || Math.abs(q.y) > 1.2) continue;
        if (this.crosses(a.pos, a.path)) {
          this.hand(a.pos, 'other');
          break;
        }
      }
    if (this.t && this.open_) {
      this.open_.t = this.blocked() ? 0 : this.open_.t + dt;
      if ((this.o.spring && this.open_.t > 0.9) || (this.open_.by === 'other' && this.open_.t > 1.6 && !this.near(1.5))) this.hand();
    }
    this.lamp(dt);
  }
  private near(r: number) {
    return this.w.actors.some((a) => a.path?.length && a.pos.distanceTo(this.g.position) < r && this.crosses(a.pos, a.path));
  }
  /** does this way lead through the door? */
  private crosses(p: THREE.Vector3, path: THREE.Vector3[]) {
    let a = this.rel(p);
    for (let i = 0; i < Math.min(3, path.length); i++) {
      const b = this.rel(path[i]);
      if (a.z * b.z < 0) {
        const k = a.z / (a.z - b.z);
        if (Math.abs(a.x + (b.x - a.x) * k) < this.W / 2 + 0.2 && Math.abs(b.y) < 1.6) return true;
      }
      a = b;
    }
    return false;
  }
  /** the thing with the lamp has to stop, and find out what a door is */
  private lamp(dt: number) {
    const L = this.w.obj.lamp;
    if (L?.pos && !this.t && L.vis && L.state === 'script' && L.path?.length && L.pos.distanceTo(this.p) < 1.9 && this.crosses(L.pos, L.path))
      return this.hand(L.pos, 'other');
    if (!L?.pos || this.t || !L.vis || !(L.state === 'hunt' || L.state === 'search')) {
      this.stay = null;
      this.held = 0;
      return;
    }
    const q = this.rel(L.pos),
      at = Math.abs(q.z) < 0.95 && Math.abs(q.x) < this.W / 2 + 0.55 && Math.abs(q.y) < 1.4;
    if (!this.stay) {
      if (!at || !L.path?.length || !this.crosses(L.pos, L.path)) return;
      this.stay = L.pos.clone() as THREE.Vector3;
      this.held = 0;
      this.n = 0.5;
      this.sound('rattle', 1.2);
    }
    const was = this.held;
    this.held += dt;
    L.pos.copy(this.stay);
    L.speed = 0;
    const all = this.o.hold ?? 2;
    for (const k of [0.32, 0.62, 0.82])
      if (was < all * k && this.held >= all * k) {
        this.n = 0.4 + k * 0.3;
        this.sound(k > 0.7 ? 'thump' : 'rattle', 1 + k);
      }
    if (this.held < all) return;
    /* the lock was never made for this */
    this.locked = false;
    this.dir = q.z >= 0 ? 1 : -1;
    if (this.o.dir !== undefined) this.dir = this.o.dir;
    this.rush = 15;
    this.open(1.7);
    this.open_ = { by: 'player', t: 0 };
    this.sound('burst', 1);
    if (E.world === this.w && E.player.a && E.player.pos.distanceTo(this.p) < 9) E.shake = Math.max(E.shake, 0.5);
    this.stay = null;
  }
  // ---------- sound: what it is made of, how heavy it is
  /** the ordinary opening and closing. `onSnd` replaces it */
  voice(open: boolean) {
    this.sound(open ? 'open' : 'shut');
  }
  sound(what: 'open' | 'shut' | 'rattle' | 'thump' | 'burst', v = 1) {
    if (this.snd) doorSound(this.kind, what, this.p, v * clamp(this.W / 0.88, 0.7, 1.3));
  }
}
let count = 0;
const tmp = V(),
  doors = new WeakMap<World, Door[]>();
/** the doors of a level that anybody may open. The first one teaches the way-finder about them */
function list(w: World) {
  let l = doors.get(w);
  if (l) return l;
  doors.set(w, (l = []));
  const D = l,
    P = w.phys,
    path = P.path.bind(P);
  /* somebody who plans a way through the house counts on being able to open its doors */
  P.path = (a, b, r, lim) => {
    const shut = D.filter((d) => d.col && !d.col.off && !d.locked);
    for (const d of shut) d.col!.off = true;
    const p = path(a, b, r, lim);
    for (const d of shut) d.col!.off = false;
    return p;
  };
  return l;
}
export const doorsOf = (w: World): readonly Door[] => doors.get(w) || [];
/** made of small noises: a latch, hinges, the weight against its frame. Wood is dry, steel rings, glass shivers, a screen door bounces */
export function doorSound(kind: DoorKind, what: 'open' | 'shut' | 'rattle' | 'thump' | 'burst', p?: THREE.Vector3, v = 1) {
  const c = A.c,
    /* the sound desk is getting doors of its own (docs/handbook/sound.md). As soon as they are there, they are the ones you hear */
    theirs = (A as unknown as { door?: typeof doorSound }).door;
  if (theirs) return theirs.call(A, kind, what, p, v);
  if (!c || c.state !== 'running') return;
  const K = {
      wood: { f: 1, latch: 1500, body: 118, creak: 0.05, ring: 0, rattle: 0 },
      heavy: { f: 0.7, latch: 900, body: 74, creak: 0.075, ring: 0, rattle: 0 },
      metal: { f: 0.85, latch: 2100, body: 92, creak: 0.02, ring: 0.09, rattle: 0 },
      glass: { f: 1.05, latch: 1700, body: 130, creak: 0.02, ring: 0, rattle: 0.12 },
      screen: { f: 1.5, latch: 2600, body: 210, creak: 0.07, ring: 0.02, rattle: 0.05 },
      sauna: { f: 0.9, latch: 620, body: 104, creak: 0.03, ring: 0, rattle: 0 },
    }[kind],
    t = c.currentTime + 0.004,
    R = Math.random,
    d = A.node({ p, v: 0.62 * v, rev: kind === 'metal' ? 0.4 : 0.16 });
  const latch = (q: number, k = 1) => {
      A.nz(d, q, 0.022, 0.5 * k, { f: K.latch, q: 2.2 });
      A.osc(d, q, K.latch * 0.34, 0.03, 0.16 * k, { w: 'triangle', to: K.latch * 0.2 });
    },
    bang = (q: number, k = 1) => {
      A.osc(d, q, K.body, 0.2 + 0.1 / K.f, 0.8 * k, { to: K.body * 0.42 });
      A.nz(d, q, 0.07, 0.42 * k, { f: 420 * K.f, q: 0.7 });
      if (K.ring) for (const f of [197, 331, 523, 877]) A.osc(d, q, f * (0.99 + R() * 0.02), 0.7, K.ring * k);
      if (K.rattle) for (let i = 0; i < 5; i++) A.nz(d, q + 0.01 + i * 0.021, 0.02, K.rattle * k * (1 - i * 0.16), { f: 3600 + R() * 1500, q: 5 });
    };
  if (what === 'open') {
    latch(t);
    let q = (190 + R() * 60) * K.f;
    const n = kind === 'heavy' ? 11 : 7;
    for (let i = 0; i < n; i++) {
      A.osc(d, t + 0.1 + i * (0.075 + R() * 0.02), q, 0.085, K.creak * (0.6 + R()), { w: 'sawtooth', to: q * (1.03 + R() * 0.12) });
      q *= 1.01 + R() * 0.045;
    }
    A.nz(d, t + 0.08, 0.5, 0.05, { k: 'pink', f: 500 * K.f, q: 0.6, a: 0.12 });
    if (K.rattle) bang(t + 0.04, 0.16);
  } else if (what === 'shut') {
    A.nz(d, t, 0.26, 0.05, { k: 'pink', f: 420 * K.f, q: 0.6, a: 0.1 });
    bang(t + 0.24);
    latch(t + 0.262, 0.8);
    if (kind === 'screen') {
      bang(t + 0.42, 0.45);
      bang(t + 0.53, 0.2);
    }
  } else if (what === 'rattle')
    for (let i = 0; i < 4; i++) {
      latch(t + i * (0.07 + R() * 0.05), 0.75);
      A.osc(d, t + i * 0.09, K.body * 1.5, 0.06, 0.3, { to: K.body });
    }
  else if (what === 'thump') bang(t, 1.15);
  else {
    bang(t, 1.5);
    latch(t + 0.02, 1.3);
    A.nz(d, t + 0.02, 0.34, 0.5, { f: 1300 * K.f, q: 0.5, to: 300 });
    bang(t + 0.2, 0.8);
  }
}
