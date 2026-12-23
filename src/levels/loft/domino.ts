// Toby's line: one row of dominoes through the whole loft, drawn as four instanced meshes, that can shiver, fall and stand up again.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { C, canvas, clamp, damp, PI, rng, TAU, V } from '../../core/util';
import { canvasTex } from '../../gfx/textures';
import type { World } from '../../core/world';
import { Ride } from './fall';
import { F, lay, LINE, PIECE, SHELF, type Leg, type On, type Stand } from './plan';

const DOTS: Record<number, number[][]> = {
  0: [],
  1: [[0, 0]],
  2: [
    [-1, 1],
    [1, -1],
  ],
  3: [
    [-1, 1],
    [0, 0],
    [1, -1],
  ],
  4: [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ],
  5: [
    [-1, 1],
    [1, 1],
    [0, 0],
    [-1, -1],
    [1, -1],
  ],
  6: [
    [-1, 1],
    [1, 1],
    [-1, 0],
    [1, 0],
    [-1, -1],
    [1, -1],
  ],
};
/** the four faces there are: how many pips above and below the line, the body, the pips. White bodies are tinted piece by piece */
const LOOK: [number, number, string, string][] = [
  [3, 5, '#ffffff', '#1c1712'],
  [6, 1, '#ffffff', '#1c1712'],
  [4, 2, '#1a1816', '#efe8d8'],
  [2, 6, '#1a1816', '#efe8d8'],
];
let ink: THREE.MeshStandardMaterial | null = null;
/** all of them on one small picture: faces above, backs below. Drilled pips, a brass pin in the two real sets, and edges that have been in pockets */
export function pieceMat() {
  if (ink) return ink;
  const [cv, g] = canvas(512, 512),
    W = 128,
    H = 256,
    r = rng(28);
  LOOK.forEach(([top, low, body, dots], s) => {
    for (const back of [0, 1]) {
      g.save();
      g.translate(s * W, back * H);
      g.beginPath();
      g.rect(0, 0, W, H);
      g.clip();
      g.fillStyle = body;
      g.fillRect(0, 0, W, H);
      for (let k = 0; k < 26; k++) {
        g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(60,40,20,.06)';
        g.fillRect(r() * W, r() * H, r.r(8, 70), r.r(1, 4));
      }
      const rim = (x0: number, y0: number, x1: number, y1: number) => {
        const q = g.createLinearGradient(x0, y0, x1, y1);
        q.addColorStop(0, s < 2 ? 'rgba(70,45,20,.34)' : 'rgba(255,240,215,.2)');
        q.addColorStop(1, 'rgba(120,90,60,0)');
        g.fillStyle = q;
        g.fillRect(0, 0, W, H);
      };
      rim(0, 0, 11, 0);
      rim(W, 0, W - 11, 0);
      rim(0, 0, 0, 11);
      rim(0, H, 0, H - 11);
      if (!back) {
        g.fillStyle = dots;
        g.fillRect(16, H / 2 - 2.5, W - 32, 5);
        for (const [n, cy] of [
          [top, H * 0.25],
          [low, H * 0.75],
        ])
          for (const [x, y] of DOTS[n]) {
            const X = W / 2 + x * W * 0.27,
              Y = cy - y * H * 0.135;
            g.fillStyle = dots;
            g.beginPath();
            g.arc(X, Y, 13, 0, TAU);
            g.fill();
            g.lineWidth = 2.6;
            g.strokeStyle = 'rgba(0,0,0,.45)';
            g.beginPath();
            g.arc(X, Y, 12, PI * 1.05, PI * 1.95);
            g.stroke();
            g.strokeStyle = 'rgba(255,255,255,.34)';
            g.beginPath();
            g.arc(X, Y, 12, PI * 0.1, PI * 0.9);
            g.stroke();
          }
        if (s > 1) {
          g.fillStyle = '#c49a48';
          g.beginPath();
          g.arc(W / 2, H / 2, 7, 0, TAU);
          g.fill();
          g.fillStyle = 'rgba(255,255,255,.5)';
          g.beginPath();
          g.arc(W / 2 - 2, H / 2 - 2, 2.4, 0, TAU);
          g.fill();
        }
      } else if (s > 1) {
        /* the back of a real one: a lozenge in a frame */
        g.strokeStyle = 'rgba(239,232,216,.5)';
        g.lineWidth = 3;
        g.strokeRect(18, 20, W - 36, H - 40);
        g.beginPath();
        g.moveTo(W / 2, 52);
        g.lineTo(W - 34, H / 2);
        g.lineTo(W / 2, H - 52);
        g.lineTo(34, H / 2);
        g.closePath();
        g.stroke();
      }
      g.restore();
    }
  });
  return (ink = mat(null, { rough: 0.4, map: canvasTex(cv), key: 'domino' }));
}
/** one piece standing on the floor, showing its pips to +z: twelve triangles, the rest is on the picture */
export function piece(b: Builder, s: number) {
  const { h, w, d } = PIECE,
    a = w / 2,
    c = d / 2,
    /* u and v of a face, and one plain spot for the sides */
    f = (row: number) => [s / 4 + 0.002, 1 - (row + 1) / 2 + 0.002, s / 4 + 0.248, 1 - row / 2 - 0.002],
    pic = ([u0, v0, u1, v1]: number[]) => [u0, v0, u1, v0, u1, v1, u0, v1],
    [x, y] = [s / 4 + 0.03, 0.75 - 0.03],
    plain = [x, y, x, y, x, y, x, y];
  b.use(pieceMat(), '#ffffff');
  b.quad([-a, 0, c], [a, 0, c], [a, h, c], [-a, h, c], pic(f(0)));
  b.quad([a, 0, -c], [-a, 0, -c], [-a, h, -c], [a, h, -c], pic(f(1)));
  b.quad([a, 0, c], [a, 0, -c], [a, h, -c], [a, h, c], plain);
  b.quad([-a, 0, -c], [-a, 0, c], [-a, h, c], [-a, h, -c], plain);
  b.quad([-a, h, c], [a, h, c], [a, h, -c], [-a, h, -c], plain);
  b.quad([-a, 0, -c], [a, 0, -c], [a, 0, c], [-a, 0, c], plain);
}
/** what Toby had: two real sets that went missing from the church hall, lath from the garage, and one good afternoon with the paint */
const PAINT = ['#b8402e', '#c8662c', '#d99a34', '#d8c04a', '#8aa04a', '#4a8a68', '#3f7f8c', '#4a6a9a', '#6a5a94', '#9a5a7a'];
function tint(i: number, q: Stand, k: number, r: () => number): [set: number, c: string] {
  const wood = ['#c9a878', '#bd9a68', '#d4b88c'];
  switch (q.on) {
    case 'books':
      return i % 2 ? [0, '#efe6d0'] : [2, '#8c2f24'];
    case 'sofa':
    case 'corner':
    case 'skis':
      return [1, PAINT[Math.floor(k / 4) % PAINT.length]];
    case 'drum':
      return [3, '#ffffff'];
    case 'stick':
      return [0, '#efe6d0'];
    case 'cases':
    case 'shelf':
      return [1, '#e0b13c'];
  }
  /* on the floor: black and white round the lamp, anything he could find elsewhere */
  if (q.x > 1.2) return i % 2 ? [2 + (i % 4 === 1 ? 1 : 0), '#ffffff'] : [i % 4 ? 0 : 1, '#efe6d0'];
  const a = r();
  return a < 0.42 ? [2 + (a < 0.2 ? 1 : 0), '#ffffff'] : a < 0.72 ? [a < 0.55 ? 0 : 1, '#efe6d0'] : [a < 0.86 ? 0 : 1, wood[Math.floor(r() * 3)]];
}
export interface DominoO {
  line?: Leg[];
  gap?: number;
  /** how many are missing at the end to begin with. 1: the one in Toby's pocket */
  missing?: number;
  /** all of them lie there already */
  fallen?: boolean;
  /** crossings: places where the line has a bridge over it and does not stop you, as [x0, z0, x1, z1] */
  open?: [number, number, number, number][];
  /** nothing to bump into (for a copy on a table) */
  ghost?: boolean;
  y?: number;
}
export class Domino {
  /** where every piece stands: x and z in the level, y above the loft floor */
  at: Stand[];
  n: number;
  /** how tall a piece is */
  tall = PIECE.h;
  /** a camera that rides along with the fall and knows the room: `hit(i)`, `step(dt)`, then `p`, `a`, `fov`, `range` */
  ride = () => new Ride(this);
  /** the pieces that are in the air right now have a place here: how far over each one is, 0 to 1 */
  a: Float32Array;
  g = new THREE.Group();
  /** follows the front of the fall, for a camera */
  front = V();
  /** which way the front is going */
  way = 0;
  /** how many at the end are not there yet */
  missing: number;
  running = false;
  /** somebody walked into it. Called at most every second or so with the number of the nearest piece */
  onTouch: ((i: number, p: THREE.Vector3) => void) | null = null;
  /** the bell at the end was rung */
  onBell: (() => void) | null = null;
  bell = new THREE.Group();
  private set: THREE.InstancedMesh[] = [];
  private who: [set: number, slot: number][] = [];
  private sh: Float32Array;
  private y: number;
  private swing = 0;
  private sv = 0;
  private last = 0;
  constructor(w: World, o: DominoO = {}) {
    this.at = lay(o.line ?? LINE, o.gap ?? PIECE.gap);
    this.n = this.at.length;
    this.a = new Float32Array(this.n);
    this.sh = new Float32Array(this.n);
    this.y = o.y ?? F;
    this.missing = o.missing ?? 1;
    const r = rng(9),
      lists: { i: number; c: string }[][] = [[], [], [], []];
    let k = 0,
      on: On | '' = '';
    this.at.forEach((q, i) => {
      if (!(on && ['sofa', 'corner', 'skis'].includes(on) && ['sofa', 'corner', 'skis'].includes(q.on)) && q.on !== on) k = 0;
      on = q.on;
      const [s, c] = tint(i, q, k++, r);
      this.who.push([s, lists[s].length]);
      lists[s].push({ i, c });
    });
    LOOK.forEach((_l, s) => {
      const b = new Builder();
      piece(b, s);
      const m = new THREE.InstancedMesh(b.merged(), pieceMat(), Math.max(1, lists[s].length));
      m.count = lists[s].length;
      lists[s].forEach((q, j) => m.setColorAt(j, C(s < 2 ? q.c : '#ffffff')));
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      m.matrixAutoUpdate = false;
      this.set.push(m);
      this.g.add(m);
    });
    w.scene.add(this.g);
    if (!o.ghost) this.solids(w, o.open ?? []);
    if (o.fallen) this.a.fill(1);
    for (let i = 0; i < this.n; i++) this.pose(i);
    this.flush();
    this.front.copy(this.pos(0));
    this.hang();
    w.scene.add(this.bell);
    w.obj.domino = this;
    w.ups.push((dt, t) => this.tick(dt, t));
  }
  /** where the pieces that are there stand, in the level, in the order they fall */
  get pts() {
    const n = this.n - this.missing;
    if (this.pt.length !== n) this.pt = Array.from({ length: n }, (_, i) => this.pos(i));
    return this.pt;
  }
  private pt: THREE.Vector3[] = [];
  /** where piece i stands, in the level */
  pos(i: number, o = V()) {
    const q = this.at[clamp(i, 0, this.n - 1)];
    return o.set(q.x, this.y + q.y, q.z);
  }
  /** the piece nearest to a point */
  near(p: THREE.Vector3, hi = 9) {
    let b = 0,
      d = 1e9;
    for (let i = 0; i < this.n; i++) {
      const q = this.at[i],
        e = (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
      if (e < d && q.y < hi) ((d = e), (b = i));
    }
    return { i: b, d: Math.sqrt(d) };
  }
  /** put the last piece down, or take it away again */
  setLast(on = true) {
    return this.setMissing(on ? 0 : 1);
  }
  /** take the last n away, for whoever wants to stand them up by hand */
  setMissing(n: number) {
    const a = this.missing;
    this.missing = n;
    for (let i = this.n - Math.max(a, n); i < this.n; i++) this.pose(i);
    this.flush();
    return this;
  }
  /** a push at piece i: it leans, its neighbours a little less, and nobody falls */
  wobble(i: number, k = 1) {
    for (let j = -4; j <= 4; j++)
      if (this.sh[i + j] !== undefined && !this.a[i + j]) this.sh[i + j] = Math.max(this.sh[i + j], k * (1 - Math.abs(j) / 5));
  }
  /** the first piece under somebody's finger: 0 = it stands, 1 = there is no way back. The push itself is `run` */
  lean(k: number) {
    this.tip = clamp(k);
    this.pose(0);
    this.flush();
  }
  private tip = 0;
  /** stand them all up again */
  reset() {
    this.tip = 0;
    this.stopRun?.(false);
    this.a.fill(0);
    this.sh.fill(0);
    for (let i = 0; i < this.n; i++) this.pose(i);
    this.flush();
    this.front.copy(this.pos(0));
    return this;
  }
  /** all of them lie there, at once. True when the last one is among them (and then the bell has been rung) */
  finish(): boolean {
    const ok = !this.missing;
    this.tip = 0;
    this.stopRun?.(ok);
    for (let i = 0; i < this.n - this.missing; i++) ((this.a[i] = 1), this.pose(i));
    this.flush();
    this.front.copy(this.pos(this.n - 1 - this.missing));
    if (ok) this.ring(0.5);
    return ok;
  }
  get fallen() {
    return this.a[Math.max(0, this.n - 1 - this.missing)] > 0.9;
  }
  private stopRun: ((ok: boolean) => void) | null = null;
  /**
   * Push it. `onStep` hears about every piece as it goes: its number, how many there are, where it is, and what it stands on (`q.on`).
   * Resolves true when the bell has rung, false when the line stopped short because a piece is missing.
   */
  run(
    onStep?: (i: number, n: number, p: THREE.Vector3, q: Stand) => void,
    o: { from?: number; to?: number; speed?: number; quiet?: boolean } = {},
  ): Promise<boolean> {
    this.stopRun?.(false);
    this.tip = 0;
    this.running = true;
    const end = Math.min(o.to ?? this.n, this.n - this.missing);
    let i = o.from ?? 0,
      t = 0,
      nx = 0;
    const live: { i: number; t: number }[] = [];
    this.front.copy(this.pos(i));
    return new Promise((res) => {
      const done = (ok: boolean) => {
        this.step = null;
        this.stopRun = null;
        this.running = false;
        res(ok);
      };
      this.stopRun = done;
      this.step = (dt) => {
        t += dt * (o.speed ?? 1);
        while (i < end && t >= nx) {
          const q = this.at[i];
          live.push({ i, t: nx });
          onStep?.(i, end, this.pos(i), q);
          if (!o.quiet) this.tock(i, q);
          this.way = q.yaw;
          /* uphill every push has to lift: slower. The first ones take a breath */
          nx += (q.up > 0.01 ? 0.062 : q.up < -0.01 ? 0.044 : 0.05) * (i < 6 ? 1.9 - i * 0.15 : 1);
          i++;
        }
        const f = this.pos(Math.min(i, this.n - 1));
        this.front.x = damp(this.front.x, f.x, 9, dt);
        this.front.y = damp(this.front.y, f.y, 9, dt);
        this.front.z = damp(this.front.z, f.z, 9, dt);
        for (let k = live.length - 1; k >= 0; k--) {
          const q = live[k],
            u = (t - q.t) / 0.17;
          this.a[q.i] = u >= 1.5 ? 1 : u >= 1 ? 1 - 0.07 * Math.sin((u - 1) * 2 * PI) : Math.max(0.02, u * u);
          this.pose(q.i);
          if (u >= 1.5) live.splice(k, 1);
          if (q.i === this.n - 1 && u >= 0.6 && this.sv === 0 && this.swing === 0) this.ring();
        }
        this.flush();
        if (i >= end && !live.length) done(end === this.n);
      };
    });
  }
  private step: ((dt: number) => void) | null = null;
  /** ring the little bell at the end */
  ring(v = 1) {
    this.sv = 7 * v;
    const c = A.c;
    if (c && c.state === 'running') {
      const d = A.node({ p: this.bell.position, v: 0.5 * v, rev: 0.45, ref: 3 }),
        t = c.currentTime + 0.005;
      A.bellAt(d, t, 2093, 0.55, 2.6, false);
      A.bellAt(d, t + 0.16, 2093, 0.24, 2.1, false);
      A.bellAt(d, t + 0.35, 2093, 0.1, 1.6, false);
    }
    this.onBell?.();
  }
  /** the sound one piece makes on whatever is under it */
  private tock(i: number, q: Stand) {
    const c = A.c;
    if (!c || c.state !== 'running') return;
    const [f, b] = (
      {
        floor: [1500, 210],
        books: [900, 150],
        sofa: [1100, 120],
        corner: [1050, 130],
        skis: [2100, 330],
        drum: [700, 92],
        stick: [2400, 380],
        cases: [2700, 520],
        shelf: [1700, 260],
      } as Record<On, number[]>
    )[q.on];
    const d = A.node({ p: this.pos(i), v: 0.42, rev: 0.12, ref: 1.6 }),
      t = c.currentTime + 0.004 + Math.random() * 0.012,
      r = 0.9 + 0.22 * ((i * 0.618) % 1);
    A.nz(d, t, 0.022, 0.55, { f: f * r, q: 3 });
    A.osc(d, t, b * r, q.on === 'drum' ? 0.16 : 0.045, 0.3, { w: 'triangle', to: b * r * 0.7 });
  }
  private M = new THREE.Matrix4();
  private N = new THREE.Matrix4();
  private pose(i: number) {
    const q = this.at[i],
      [s, k] = this.who[i],
      m = this.set[s],
      a = this.a[i],
      gone = i >= this.n - this.missing;
    if (gone) {
      m.setMatrixAt(k, this.M.makeScale(0, 0, 0));
      return;
    }
    /* how far it can lean before the next one stops it: less uphill, more downhill, flat at the end of the line */
    const lim = i === this.n - 1 - this.missing && this.missing ? PI / 2 : i === this.n - 1 ? 2.2 : q.up > 0.01 ? 0.72 : q.up < -0.01 ? 1.3 : 1.12;
    /* 0.15: a piece this tall and this thick goes over by itself from there */
    let lean = Math.max(a * lim, i ? 0 : this.tip * 0.15);
    if (this.sh[i] > 0) lean += 0.11 * this.sh[i] * Math.sin(this.sh[i] * 26);
    const d = PIECE.d / 2,
      j = i * 0.618 - Math.floor(i * 0.618) - 0.5;
    this.M.makeTranslation(q.x, this.y + q.y, q.z);
    this.M.multiply(this.N.makeRotationY(q.yaw + j * 0.1));
    if (lean > 0)
      this.M.multiply(this.N.makeTranslation(0, 0, d))
        .multiply(this.N.makeRotationX(lean))
        .multiply(this.N.makeTranslation(0, 0, -d));
    else if (lean < 0)
      this.M.multiply(this.N.makeTranslation(0, 0, -d))
        .multiply(this.N.makeRotationX(lean))
        .multiply(this.N.makeTranslation(0, 0, d));
    if (i % 3 === 0) this.M.multiply(this.N.makeRotationY(PI));
    m.setMatrixAt(k, this.M);
  }
  private flush() {
    for (const m of this.set) m.instanceMatrix.needsUpdate = true;
  }
  private hang() {
    const b = new Builder();
    b.use(mat(null, { rough: 0.3, metal: 0.85 }), '#c89a42');
    b.lathe(
      0,
      -0.088,
      0,
      [
        [0.034, 0],
        [0.032, 0.006],
        [0.024, 0.02],
        [0.019, 0.042],
        [0.011, 0.055],
        [0.001, 0.058],
      ],
      16,
    );
    b.col('#6a4a24');
    b.sphere(0, -0.088, 0, 0.007, 0.007, 0.007, 8, 6);
    b.use(mat(null, { rough: 0.8, key: 'twine' }), '#d8c8a0');
    b.bar(0, -0.03, 0, 0, 0, 0, 0.0025, 5);
    const g = b.build();
    g.traverse((m: any) => {
      if (m.isMesh) m.matrixAutoUpdate = true;
    });
    this.bell.add(g);
    this.bell.position.set(0.8, this.y + SHELF + 0.15, 4.15);
  }
  private tick(dt: number, _t: number) {
    this.step?.(dt);
    /* the bell, a small pendulum */
    if (this.sv || this.swing) {
      this.sv += (-this.swing * 95 - this.sv * 1.3) * Math.min(dt, 0.03);
      this.swing += this.sv * Math.min(dt, 0.03);
      if (Math.abs(this.sv) + Math.abs(this.swing) < 0.004) this.sv = this.swing = 0;
      this.bell.rotation.z = clamp(this.swing, -0.9, 0.9);
    }
    let any = false;
    for (let i = 0; i < this.n; i++)
      if (this.sh[i] > 0) {
        this.sh[i] = Math.max(0, this.sh[i] - dt * 0.85);
        this.pose(i);
        any = true;
      }
    if (any) this.flush();
    /* whoever leans on the string that keeps people off it makes it shiver */
    this.last -= dt;
    const P = E.player;
    if (P.mode === 'foot' && P.a && !E.cine && this.last <= 0 && !this.running && !this.a[0] && Math.abs(P.pos.y - this.y) < 0.4) {
      const m = Math.hypot(E.input.mx, E.input.my);
      if (m > 0.4) {
        const q = this.near(P.pos, 0.6);
        if (q.d < P.a.r + 0.13) {
          const s = this.at[q.i],
            to = Math.atan2(s.x - P.pos.x, s.z - P.pos.z);
          if (Math.cos(to - P.yaw) > 0.5) {
            this.last = 1.1;
            this.wobble(q.i);
            A.sfx('click', { p: this.pos(q.i), v: 0.5, r: 0.7 });
            this.onTouch?.(q.i, this.pos(q.i));
          }
        }
      }
    }
  }
  /** nobody can walk through it, and nobody can knock it over by accident */
  private solids(w: World, open: [number, number, number, number][]) {
    const free = (x: number, z: number) => open.some((o) => x > o[0] && x < o[2] && z > o[1] && z < o[3]);
    let i = 0;
    while (i < this.n) {
      const a = this.at[i];
      let j = i;
      while (
        j + 1 < this.n &&
        this.at[j + 1].on === a.on &&
        Math.abs(this.at[j + 1].yaw - a.yaw) < 0.3 &&
        free(this.at[j + 1].x, this.at[j + 1].z) === free(a.x, a.z) &&
        (!a.up || j - i < 5)
      )
        j++;
      const b = this.at[j];
      if (!free(a.x, a.z) || !free(b.x, b.z)) {
        const l = Math.hypot(b.x - a.x, b.z - a.z) + PIECE.gap,
          yaw = Math.atan2(b.x - a.x || Math.sin(a.yaw) * 1e-6, b.z - a.z || Math.cos(a.yaw) * 1e-6),
          y = Math.max(a.y, b.y),
          /* a crouching child fits under the skis and the top of the hockey stick */
          y0 = a.on === 'skis' ? 0.92 : a.on === 'stick' && Math.min(a.y, b.y) > 0.95 ? 0.92 : 0;
        w.phys.box((a.x + b.x) / 2, (a.z + b.z) / 2, 0.12, l, this.y + y0, this.y + Math.max(0.47, y + 0.12), yaw, { nocam: true, tag: 'domino' });
      }
      i = j + 1;
    }
  }
}
