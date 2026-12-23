// A long row of dominoes standing in a room, and the moment it goes. The row is data, so a level can lay it and a scene can set it off:
//   const line = new DominoLine(w, { legs: [{ way: [[0, 0, 0], [2, 0, 0.5]] }] });
//   await dominoRun(s, line, { who: 'june' });        a finger, a push, and then nobody can stop it
import * as THREE from 'three';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import type { World } from '../../core/world';
import type { Dir } from '../../story/director';
import { ui } from '../../ui/ui';
import { Builder } from '../../gfx/builder';
import { canvasTex } from '../../gfx/textures';
import { glow, mat, patch } from '../../gfx/materials';
import { canvas, clamp, damp, lerp, rng, smooth, V, PI, TAU } from '../../core/util';
import { helpFor, play, SKIN, snd } from './h1-kit';
import { SLEEVE } from './h1-hands';
import { Sleeper } from './h1-dog';

/** a way point: x, height of whatever the piece stands on, z. The height holds until the next point (a stair of books), or slopes towards it if the fourth value is 1 (a plank) */
export type Way = [x: number, y: number, z: number, slope?: number];
/** how the camera goes along with a leg: from above, behind the front, ahead of it looking back, or beside it, on its left or on its right */
export type View = 'above' | 'chase' | 'ahead' | 'side' | 'right';
export interface Leg {
  way: Way[];
  /** corners stay corners */
  straight?: boolean;
  /** what the last piece of this leg sets off before the next leg begins */
  then?: Trick;
  view?: View;
}
export interface LineData {
  legs: Leg[];
  /** metres from piece to piece (0.031), and how tall a piece is (0.06) */
  step?: number;
  tall?: number;
  /** metres a second (0.72) */
  speed?: number;
  seed?: number;
  /** false: the very last piece is missing */
  last?: boolean;
  /** where its middle is, and which way it is turned. Way points are measured from here */
  at?: [number, number, number];
  yaw?: number;
}
/** something the row sets off. Its places are in the row's own coordinates */
export interface Trick {
  /** seconds until the next leg starts to fall */
  dur: number;
  /** how far over the last piece of the leg goes (radians) */
  lie?: number;
  build(line: DominoLine, end: THREE.Vector3, dir: THREE.Vector3): void;
  /** put it where it is t seconds after it was set off; 0 = waiting */
  seek(t: number, dt: number): void;
  view(t: number): { p: THREE.Vector3; a: THREE.Vector3; fov: number; range?: number };
  cues?: [number, () => void][];
}
/** a camera that belongs to a row and knows the room it is in. It is told which piece has just been hit, and says where it wants to be */
export interface DominoRide {
  p: THREE.Vector3;
  a: THREE.Vector3;
  fov: number;
  range?: number;
  hit(i: number): void;
  step(dt: number): void;
}
/** any row the run can work with: where the pieces stand in the world, in the order they fall, and a way to let them go. The loft's `w.obj.domino` is one */
export interface DominoLike {
  pts: THREE.Vector3[];
  /** resolves when everything lies still; `false` = it stopped short, because a piece is missing */
  run(on?: (i: number, n: number, p: THREE.Vector3) => void): Promise<unknown> | void;
  /** how tall a piece is (0.085) */
  tall?: number;
  /** the first piece leans under the finger: 0 = it stands, 1 = there is no way back */
  lean?(k: number): void;
  /** a shiver at piece i */
  wobble?(i: number, k?: number): void;
  /** everything lies there at once: for somebody who skips it. `false` = without the last one */
  finish?(): boolean | void;
  /** its own camera. Without one the run looks for a view with nothing in front of it */
  ride?(): DominoRide;
}
// prettier-ignore
const PIPS: [number, number][][] = [
  [],
  [[0, 0]],
  [[-1, -1], [1, 1]],
  [[-1, -1], [0, 0], [1, 1]],
  [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
];
const BODY: [string, string][] = [
  ['#2a2522', '#f2e6cc'],
  ['#dacdb0', '#2c2420'],
  ['#a93a2b', '#f6e8cc'],
  ['#33705c', '#f2e6cc'],
  ['#c58f52', '#33231a'],
];
let atlas: THREE.Texture | null = null;
/** 32 faces, 8 across and 4 down */
function faces() {
  if (atlas) return atlas;
  const [c, g] = canvas(1024, 1024),
    r = rng(28),
    W = 128,
    H = 256;
  for (let i = 0; i < 32; i++) {
    const [b, p] = BODY[i < 14 ? 0 : i < 22 ? 1 : i < 26 ? 2 : i < 29 ? 3 : 4],
      a = r.i(0, 6),
      e = r.i(0, 6);
    g.save();
    g.translate((i % 8) * W, Math.floor(i / 8) * H);
    g.fillStyle = b;
    g.fillRect(0, 0, W, H);
    for (let k = 0; k < 30; k++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.06)';
      g.fillRect(r() * W, r() * H, r.r(8, 60), r.r(1, 4));
    }
    g.fillStyle = p;
    g.fillRect(18, H / 2 - 2.5, W - 36, 5);
    [a, e].forEach((n, k) => {
      for (const [x, y] of PIPS[n]) {
        const X = W / 2 + x * 31,
          Y = H * (0.25 + k * 0.5) + y * 33;
        g.beginPath();
        g.arc(X, Y, 12.5, 0, TAU);
        g.fillStyle = p;
        g.fill();
        /* drilled: dark at the top edge, light at the bottom */
        g.lineWidth = 2.4;
        g.strokeStyle = 'rgba(0,0,0,.42)';
        g.beginPath();
        g.arc(X, Y, 12, PI * 1.05, PI * 1.95);
        g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.3)';
        g.beginPath();
        g.arc(X, Y, 12, PI * 0.1, PI * 0.9);
        g.stroke();
      }
    });
    g.restore();
  }
  atlas = canvasTex(c);
  atlas.wrapS = atlas.wrapT = THREE.ClampToEdgeWrapping;
  return atlas;
}
let stuff: { m: THREE.MeshStandardMaterial; sh: THREE.Material } | null = null;
function material() {
  if (stuff) return stuff;
  const m = new THREE.MeshStandardMaterial({ map: faces(), roughness: 0.3, metalness: 0, envMapIntensity: 1.2 });
  patch(m, { rim: 0.35 });
  const f = m.onBeforeCompile,
    k = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    f.call(m, s, r);
    s.vertexShader =
      'attribute vec2 aFace;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv=vMapUv*vec2(.125,.25)+aFace;');
  };
  m.customProgramCacheKey = () => k + 'domino';
  const [c, g] = canvas(64, 64),
    q = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  q.addColorStop(0, 'rgba(0,0,0,1)');
  q.addColorStop(0.3, 'rgba(0,0,0,.86)');
  q.addColorStop(0.62, 'rgba(0,0,0,.3)');
  q.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, 64, 64);
  const sh = glow('#0a0604', 1, { map: canvasTex(c), transparent: true, opacity: 0.74 });
  sh.polygonOffset = true;
  sh.polygonOffsetFactor = sh.polygonOffsetUnits = -2;
  return (stuff = { m, sh });
}
/** one piece: h tall, half as wide. Its broad sides carry the picture, the narrow ones the plain edge of it */
function piece(h: number, w: number, t: number) {
  const b = new Builder();
  b.use(mat(null));
  b.box(0, 0, 0, w, h, t, { r: t * 0.16 });
  const g = b.merged(),
    p = g.getAttribute('position'),
    n = g.getAttribute('normal'),
    u = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) {
    const broad = Math.abs(n.getZ(i)) > 0.7,
      s = n.getZ(i) < 0 ? -1 : 1,
      v = clamp(p.getY(i) / h, 0.012, 0.988);
    u.setXY(i, broad ? clamp((p.getX(i) * s) / w + 0.5, 0.012, 0.988) : 0.04, v);
  }
  g.deleteAttribute('color');
  return g;
}
const M = new THREE.Matrix4(),
  M2 = new THREE.Matrix4(),
  Z = new THREE.Vector3();
/** the way of a leg, measured: where is it after s metres? */
function measure(l: Leg) {
  const w = l.way,
    n = w.length,
    P: [number, number, number, number][] = [],
    K = l.straight ? 1 : 24,
    // prettier-ignore
    c = n > 2 && !l.straight ? new THREE.CatmullRomCurve3(w.map((q) => V(q[0], 0, q[2])), false, 'centripetal') : null;
  let L = 0;
  const S: number[] = [];
  for (let i = 0; i < n - 1; i++)
    for (let k = i ? 1 : 0; k <= K; k++) {
      const q = c ? c.getPoint((i + k / K) / (n - 1)) : V(lerp(w[i][0], w[i + 1][0], k / K), 0, lerp(w[i][2], w[i + 1][2], k / K)),
        o = P[P.length - 1];
      if (o) L += Math.hypot(q.x - o[0], q.z - o[1]);
      if (k === 0 || k === K) S[i + (k ? 1 : 0)] = L;
      P.push([q.x, q.z, L, i]);
    }
  let j = 0;
  return {
    L,
    at(s: number) {
      if (s < P[j][2]) j = 0;
      while (j < P.length - 2 && P[j + 1][2] < s) j++;
      const a = P[j],
        b = P[j + 1],
        k = clamp((s - a[2]) / (b[2] - a[2] || 1));
      let i = 0;
      while (i < n - 2 && S[i + 1] <= s + 1e-6) i++;
      const slope = w[i][3] ? (w[i + 1][1] - w[i][1]) / (S[i + 1] - S[i] || 1) : 0;
      return {
        x: lerp(a[0], b[0], k),
        z: lerp(a[1], b[1], k),
        y: w[i][1] + slope * (s - S[i]),
        yaw: Math.atan2(b[0] - a[0], b[1] - a[1]),
        tilt: Math.atan(slope),
        /** metres to the nearest step up or down */
        edge: i && Math.abs(w[i][1] - w[i - 1][1]) > 0.004 && !w[i - 1][3] ? s - S[i] : 9,
        next: i < n - 2 && Math.abs(w[i + 1][1] - w[i][1]) > 0.004 && !w[i][3] ? S[i + 1] - s : 9,
      };
    },
  };
}
export class DominoLine implements DominoLike {
  root = new THREE.Group();
  /** where each piece stands, in the world */
  pts: THREE.Vector3[] = [];
  n = 0;
  /** seconds from the push to the end of the last trick */
  dur = 0;
  /** seconds since the push; below 0 = standing */
  t = -1;
  readonly h: number;
  readonly step: number;
  /** its pieces in its own coordinates, for whoever builds things around it */
  loc: { p: THREE.Vector3; yaw: number; tilt: number; leg: number }[] = [];
  legs: { a: number; b: number; t0: number; t1: number; end: number; view: View; then?: Trick }[] = [];
  /** the pieces themselves */
  mesh: THREE.InstancedMesh;
  private sh: THREE.InstancedMesh;
  private t0: Float32Array;
  private rest: Float32Array;
  private len: Float32Array;
  private lo = 0;
  private said = 0;
  private gone = false;
  private on: ((i: number, n: number, p: THREE.Vector3) => void) | null = null;
  private res: (() => void) | null = null;
  private T: number;
  private w2: number;
  private d2: number;
  private cues: [number, () => void][] = [];
  /** called every frame for as long as the row exists */
  each: ((dt: number) => void)[] = [];
  private up = (dt: number) => {
    for (const f of this.each) f(dt);
    this.tick(dt);
  };
  constructor(
    public w: World,
    public data: LineData,
  ) {
    const h = (this.h = data.tall ?? 0.06),
      step = (this.step = data.step ?? h * 0.517),
      speed = data.speed ?? 0.72,
      r = rng(data.seed ?? 12);
    this.w2 = h * 0.5;
    this.d2 = h * 0.175;
    this.root.position.set(...(data.at ?? [0, 0, 0]));
    this.root.rotation.y = data.yaw ?? 0;
    this.root.updateMatrixWorld(true);
    this.T = step / speed;
    const L = this.loc,
      t0: number[] = [],
      rest: number[] = [],
      len: number[] = [];
    let t = 0;
    data.legs.forEach((leg, k) => {
      const way = measure(leg),
        n = Math.max(2, Math.floor((way.L + 1e-4) / step) + 1),
        a = L.length;
      for (let i = 0; i < n; i++) {
        let q = way.at(Math.min(way.L, i * step));
        /* nobody can stand on the edge of a book */
        const m = this.d2 * 0.9;
        if (q.edge < m) q = way.at(i * step + (m - q.edge));
        else if (q.next < m) q = way.at(i * step - (m - q.next));
        L.push({ p: V(q.x, q.y, q.z), yaw: q.yaw, tilt: q.tilt, leg: k });
      }
      const b = L.length - 1;
      for (let i = a; i <= b; i++) {
        const o = L[i],
          x = L[i + 1],
          d = i < b ? Math.hypot(x.p.x - o.p.x, x.p.z - o.p.z) : step,
          up = i < b ? x.p.y - o.p.y - Math.tan(o.tilt) * d : 0;
        t0[i] = t;
        /* how far it goes before it meets the next one, and how it lies in the end */
        let hit = Math.asin(clamp((d - this.d2) / h, 0.05, 0.95)),
          lie = Math.acos(clamp(this.d2 / d, 0.05, 0.95));
        if (up > 0.004) lie = Math.min(lie, Math.atan2(d * 0.5 - this.d2 / 2, up) + 0.06);
        else if (up < -0.004) hit = Math.max(hit, Math.atan2(d - this.d2, Math.max(0.01, h + up)));
        if (i === b) {
          lie = leg.then?.lie ?? PI / 2 - 0.02;
          hit = lie * 0.4;
        }
        hit = Math.min(hit, lie * 0.98);
        rest[i] = lie;
        /* θ(1) = hit on a curve that ends at `lie` */
        let e0 = 0,
          e1 = 1;
        for (let j = 0; j < 14; j++) {
          const m = (e0 + e1) / 2;
          if (m * m * (3 - 2 * m) * lie < hit) e0 = m;
          else e1 = m;
        }
        len[i] = this.T / Math.max(0.12, e1);
        const f = Math.min(1, 0.42 + (i - a) * 0.055) * (up > 0.004 ? 0.72 : up < -0.004 ? 1.15 : 1);
        t += (this.T * (d / step)) / f;
      }
      const end = t0[b] + len[b] * 0.72;
      this.legs.push({ a, b, t0: t0[a], t1: t0[b], end, view: leg.view ?? 'chase', then: leg.then });
      t = end + (leg.then?.dur ?? 0);
    });
    this.dur = Math.max(t, t0[L.length - 1] + len[L.length - 1]);
    this.t0 = new Float32Array(t0);
    this.rest = new Float32Array(rest);
    this.len = new Float32Array(len);
    this.n = L.length;
    const { m, sh } = material(),
      g = piece(h, this.w2, this.d2),
      fa = new Float32Array(this.n * 2);
    for (let i = 0; i < this.n; i++) {
      const f = r.i(0, 31);
      fa[i * 2] = (f % 8) / 8;
      fa[i * 2 + 1] = 1 - (Math.floor(f / 8) + 1) / 4;
    }
    g.setAttribute('aFace', new THREE.InstancedBufferAttribute(fa, 2));
    this.mesh = new THREE.InstancedMesh(g, m, this.n);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.sh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), sh, this.n);
    this.root.add(this.sh, this.mesh);
    for (let i = 0; i < this.n; i++) {
      this.pts.push(L[i].p.clone().applyMatrix4(this.root.matrixWorld));
      this.put(i, 0);
    }
    for (const l of this.legs) {
      if (!l.then) continue;
      const e = L[l.b];
      l.then.build(this, e.p, V(Math.sin(e.yaw), 0, Math.cos(e.yaw)));
      l.then.seek(0, 0);
      for (const [q, f] of l.then.cues || []) this.cues.push([l.end + q, f]);
    }
    this.cues.sort((a, b) => a[0] - b[0]);
    this.mesh.computeBoundingSphere();
    this.sh.computeBoundingSphere();
    if (data.last === false) this.last(false);
    w.scene.add(this.root);
    w.ups.push(this.up);
  }
  /** put piece i where it is when it has fallen over by `a` */
  private put(i: number, a: number) {
    const q = this.loc[i],
      d = this.d2,
      none = this.gone && i === this.n - 1;
    M.makeRotationY(q.yaw).setPosition(q.p.x, q.p.y, q.p.z);
    if (q.tilt) M.multiply(M2.makeRotationX(-q.tilt));
    const soft = d + this.h * 0.46,
      long = soft + Math.sin(a) * this.h;
    M2.makeScale(this.w2 + this.h * 0.46, 1, long).setPosition(0, 0.0014, (long - soft) / 2);
    this.sh.setMatrixAt(i, M2.premultiply(M));
    M.multiply(M2.makeTranslation(0, 0, d / 2))
      .multiply(M2.makeRotationX(a))
      .multiply(M2.makeTranslation(0, 0, -d / 2));
    if (none) {
      M.makeScale(0, 0, 0);
      this.sh.setMatrixAt(i, M);
    }
    this.mesh.setMatrixAt(i, M);
    this.mesh.instanceMatrix.needsUpdate = this.sh.instanceMatrix.needsUpdate = true;
  }
  /** lay piece i down by hand, `a` radians over */
  lay(i: number, a: number) {
    this.put(i, a);
  }
  /** the last piece is where it belongs */
  get whole() {
    return !this.gone;
  }
  /** is the very last piece there? It is somebody's, and it may still be in his pocket */
  last(on: boolean) {
    this.gone = !on;
    this.put(this.n - 1, 0);
  }
  /** a finger leans on the first one: 0 = not at all, 1 = there is no way back */
  lean(k: number) {
    if (this.t < 0) this.put(0, k * Math.atan(this.d2 / this.h));
  }
  /** let it go. `on` hears about every piece; the promise ends when everything has come to rest */
  run(on?: (i: number, n: number, p: THREE.Vector3) => void) {
    this.on = on || null;
    this.t = 0;
    this.lo = this.said = 0;
    return new Promise<void>((r) => (this.res = r));
  }
  /** everything lies there at once */
  finish() {
    if (this.t < 0) this.t = 0;
    this.tick(this.dur + 1, true);
  }
  reset() {
    this.t = -1;
    this.lo = this.said = 0;
    for (let i = 0; i < this.n; i++) this.put(i, 0);
    for (const l of this.legs) l.then?.seek(0, 0);
  }
  remove() {
    this.root.removeFromParent();
    this.w.ups = this.w.ups.filter((u) => u !== this.up);
    this.mesh.dispose();
    this.sh.dispose();
  }
  /** which leg is falling, or whose trick is playing */
  now(t = this.t) {
    const L = this.legs;
    let i = 0;
    while (i < L.length - 1 && t >= L[i + 1].t0) i++;
    return { i, l: L[i], trick: !!L[i].then && t > L[i].end ? L[i].then! : null, u: t - L[i].end };
  }
  /** the number of the piece that is just being hit, with a fraction */
  front(t = this.t) {
    const { l } = this.now(t);
    let a = l.a,
      b = l.b;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (this.t0[m] <= t) a = m;
      else b = m;
    }
    return a + clamp((t - this.t0[a]) / (this.t0[b] - this.t0[a] || 1));
  }
  /** a place on the row, between two pieces of the same leg */
  rail(i: number, leg: number, o = new THREE.Vector3()) {
    const l = this.legs[leg],
      k = clamp(i, l.a, l.b),
      a = Math.floor(k),
      b = Math.min(l.b, a + 1);
    o.lerpVectors(this.pts[a], this.pts[b], k - a);
    /* past its ends it goes straight on */
    if (i !== k) {
      const e = i > k ? l.b : l.a,
        f = i > k ? Math.max(l.a, e - 3) : Math.min(l.b, e + 3);
      o.addScaledVector(Z.subVectors(this.pts[e], this.pts[f]).setY(0).normalize(), Math.abs(i - k) * this.step);
    }
    return o;
  }
  /** a point of its own coordinates, in the world */
  out(v: THREE.Vector3 | number[]) {
    return (Array.isArray(v) ? V(v[0], v[1], v[2]) : v.clone()).applyMatrix4(this.root.matrixWorld);
  }
  private tick(dt: number, quiet = false) {
    if (this.t < 0) return;
    const was = this.t;
    this.t += dt;
    const t = this.t;
    /* those that are falling */
    while (this.lo < this.n && this.t0[this.lo] + this.len[this.lo] < was) this.lo++;
    for (let i = this.lo; i < this.n && this.t0[i] <= t; i++) {
      const k = clamp((t - this.t0[i]) / this.len[i]);
      this.put(i, this.rest[i] * k * k * (3 - 2 * k));
    }
    let loud = 0;
    while (this.said < this.n && this.t0[this.said] <= t) {
      const i = this.said++;
      this.on?.(i, this.n, this.pts[i]);
      if (!quiet && i && loud++ < 2) snd.clack(0.5 + Math.random() * 0.35, this.pts[i], 0.92 + 0.3 * clamp(this.loc[i].p.y / 0.3));
    }
    for (const [q, f] of this.cues) if (!quiet && q > was && q <= t) f();
    for (const l of this.legs) if (l.then && t > l.end && was - l.end < l.then.dur + 3) l.then.seek(t - l.end, dt);
    if (t >= this.dur && this.res) {
      const r = this.res;
      this.res = null;
      r();
    }
  }
}

// ---- things that a row can set off
/** a skateboard on its ramp: it thinks about it, and then it goes. `from` and `to` are its middle; `ramp` is where the slope begins and ends */
export function board(o: { from: number[]; to: number[]; top: number; rise: number; foot: number; secs?: number; wait?: number }): Trick {
  const wait = o.wait ?? 0.55,
    secs = o.secs ?? 2.1,
    A0 = V(...(o.from as [number, number, number])),
    B0 = V(...(o.to as [number, number, number])),
    dir = B0.clone().sub(A0).setY(0),
    L = dir.length(),
    g = new THREE.Group(),
    wheels: THREE.Object3D[] = [],
    base = 0.19,
    wr = 0.028;
  dir.normalize();
  /** height of the ramp s metres from where the board stands */
  const y = (s: number) => {
      const k = clamp((s - o.top) / (o.foot - o.top));
      return s < o.top ? o.rise : o.rise * (1 - k) * (1 - k);
    },
    /** it creeps, it rolls, it stops against the first piece */
    way = (t: number) => {
      const k = clamp((t - wait) / secs);
      return L * (k < 0.5 ? 1.62 * k * k * (1 + 0.6 * k) : lerp(0.5265, 1, 1 - Math.pow(1 - (k - 0.5) * 2, 1.35)));
    };
  let line: DominoLine,
    said = 0;
  return {
    dur: wait + secs,
    lie: 1.08,
    build(l) {
      line = l;
      const b = new Builder();
      b.use(mat('wood', { rough: 0.5 }), '#b5763f');
      const deck = (k: number, up: number) =>
        b.surf(
          22,
          6,
          (u, v) => {
            const z = (u - 0.5) * 0.7,
              e = Math.max(0, Math.abs(z) - 0.235) / 0.115,
              w = 0.1 * Math.sqrt(1 - Math.pow(clamp(e), 2.6) * 0.86),
              x = (v - 0.5) * 2 * w;
            return [x, 0.075 + up + 0.045 * e * e + 0.006 * (x / 0.1) * (x / 0.1), z];
          },
          { flip: k < 0 },
        );
      deck(-1, 0);
      b.use(mat(null, { rough: 0.98, key: 'griptape' }), '#26282c');
      deck(1, 0.011);
      b.use(mat(null, { rough: 0.5, key: 'boardedge' }), '#d9a25c');
      const rim: number[][] = [];
      for (let i = 0; i <= 44; i++) {
        const a = (i / 44) * TAU,
          z = 0.35 * Math.sin(a),
          e = Math.max(0, Math.abs(z) - 0.235) / 0.115,
          w = 0.1 * Math.sqrt(1 - Math.pow(clamp(e), 2.6) * 0.86) * Math.sign(Math.cos(a) || 1) * Math.min(1, Math.abs(Math.cos(a)) * 6);
        rim.push([w, 0.0805 + 0.045 * e * e + 0.006, z]);
      }
      b.tube(rim, 0.0055, 5, false);
      /* a star in yellow tape, a little off */
      b.use(mat(null, { rough: 0.7, key: 'boardtape', side: THREE.DoubleSide }), '#f2b53a');
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + 0.2,
          c = a + TAU * 0.4,
          x0 = Math.sin(a) * 0.062,
          z0 = Math.cos(a) * 0.062,
          x1 = Math.sin(c) * 0.062,
          z1 = Math.cos(c) * 0.062,
          nx = (z1 - z0) * 0.055,
          nz = -(x1 - x0) * 0.055;
        b.quad([x0 - nx, 0.0905, z0 - nz], [x1 - nx, 0.0905, z1 - nz], [x1 + nx, 0.0905, z1 + nz], [x0 + nx, 0.0905, z0 + nz]);
      }
      b.use(mat(null, { rough: 0.35, metal: 0.8, key: 'trucks' }), '#9aa2a4');
      for (const s of [-1, 1]) {
        b.box(0, 0.055, s * base, 0.056, 0.02, 0.075, { r: 0.004 });
        b.bar(-0.095, wr, s * base, 0.095, wr, s * base, 0.0075, 8);
        b.box(0, wr - 0.004, s * base, 0.09, 0.03, 0.022, { r: 0.006 });
      }
      b.build(g);
      for (const s of [-1, 1])
        for (const x of [-1, 1]) {
          const q = new Builder();
          q.use(mat(null, { rough: 0.42, key: 'urethane' }), '#e8763a');
          q.push().rz(PI / 2);
          q.cyl(0, -0.018, 0, wr * 0.86, wr, 0.008, 18);
          q.cyl(0, -0.01, 0, wr, wr, 0.02, 18, { cap: false });
          q.cyl(0, 0.01, 0, wr, wr * 0.86, 0.008, 18);
          q.use(mat(null, { rough: 0.35, metal: 0.8, key: 'trucks' }), '#d8d8d0');
          q.cyl(0, -0.0195, 0, 0.009, 0.009, 0.039, 10);
          q.use(mat(null, { rough: 0.6 }), '#7a3216');
          for (const e of [-1, 1]) q.box(0.017, e * 0.0184 - 0.0008, 0, 0.012, 0.0016, 0.004);
          q.pop();
          const m = q.build();
          m.position.set(x * 0.082, wr, s * base);
          wheels.push(m);
          g.add(m);
        }
      g.traverse((m: any) => m.isMesh && (m.castShadow = true));
      /* where the light does not get to */
      const { sh } = material(),
        p = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.9).rotateX(-PI / 2), sh);
      p.position.y = 0.002;
      g.add(p);
      l.root.add(g);
    },
    seek(t, dt) {
      const s = way(t),
        a = y(s - base),
        b = y(s + base),
        c = B0.y;
      g.position.set(A0.x + dir.x * s, (a + b) / 2 + c, A0.z + dir.z * s);
      g.rotation.set(Math.atan2(a - b, base * 2), Math.atan2(dir.x, dir.z), 0, 'YXZ');
      for (const m of wheels) m.rotation.x = s / wr;
      const v = dt > 0 ? (s - way(t - dt)) / dt : 0;
      if (dt > 0 && dt < 0.2 && v > 0.08 && (said += dt) > 0.055) {
        said = 0;
        const q = clamp(v / 1.4);
        play(
          0.25 + 0.75 * q,
          (d, u) => {
            A.nz(d, u, 0.15, 0.34, { k: 'brown', f: 260 + 420 * q, q: 0.7, a: 0.03 });
            A.nz(d, u, 0.13, 0.05, { f: 1300 + 1500 * q, q: 1.1, a: 0.03 });
            if (Math.random() < 0.3) A.osc(d, u, 150 + Math.random() * 60, 0.05, 0.2, { w: 'triangle', to: 90 });
          },
          { p: line.out(g.position), rev: 0.1 },
        );
      }
    },
    view(t) {
      /* down where the next pieces stand, and it is coming */
      const e = B0.clone().addScaledVector(dir, 0.72 + 0.1 * smooth(0, 3, t));
      return {
        p: e.add(V(-dir.z * 0.13, 0.085, dir.x * 0.13)),
        a: g.position
          .clone()
          .add(V(0, 0.05, 0))
          .lerp(B0.clone().addScaledVector(dir, 0.3), 0.35),
        fov: 34,
        range: 0.9,
      };
    },
  };
}
/** what the tail trick needs of a dog: lying there, with a tail that turns about the place where it is fastened */
export interface TailDog {
  root: THREE.Object3D;
  tail: THREE.Object3D;
  eye?(k: number): void;
  breathe?(t: number, dream: number): void;
}
/** a sleeping dog. A domino falls on his tail. One eye opens, and closes again. Then the tail comes down on the other side of it */
export function tail(o: { at: number[]; yaw: number; dog?: TailDog; wait?: number; onWait?: () => void; onThump?: () => void }): Trick {
  const wait = o.wait ?? 1.7,
    at = V(...(o.at as [number, number, number]));
  let d: TailDog,
    line: DominoLine,
    b0 = 0,
    mine = -1;
  const lift = (t: number) =>
    t < wait ? 0.06 * smooth(0.02, 0.1, t) * smooth(0.5, 0.15, t) : smooth(wait, wait + 0.24, t) * smooth(wait + 0.46, wait + 0.36, t);
  const me: Trick = {
    dur: wait + 0.45,
    lie: 1.0,
    build(l) {
      line = l;
      mine = l.legs.find((q) => q.then === me)?.b ?? -1;
      d = o.dog ?? new Sleeper();
      if (!o.dog) {
        d.root.position.copy(at);
        d.root.rotation.y = o.yaw;
        l.root.add(d.root);
      }
      l.each.push((dt) => {
        b0 += dt;
        /* in his dream he is nearly there. Something has happened to his tail: he waits for more */
        d.breathe?.(b0, line.t < 0 ? smooth(0.4, 1, Math.sin(b0 * 0.37)) : 0);
      });
    },
    seek(t) {
      d.tail.rotation.set(0.62 * lift(t), 0.29 * smooth(wait + 0.1, wait + 0.42, t), 0, 'YXZ');
      d.eye?.(smooth(0.42, 0.56, t) * smooth(1.28, 1.1, t));
      /* what lay on it lies flat now */
      if (t > wait && mine >= 0) line.lay(mine, lerp(1.0, PI / 2 - 0.02, smooth(wait, wait + 0.14, t)));
    },
    view(t) {
      const c = Math.cos(o.yaw),
        s = Math.sin(o.yaw),
        q = (x: number, y: number, z: number) => V(at.x + x * c + z * s, at.y + y, at.z - x * s + z * c),
        k = smooth(0, wait, t);
      return { p: q(-0.31 + 0.03 * k, 0.12, -0.45 + 0.03 * k), a: q(-0.07, 0.045, -0.11), fov: 38, range: 0.4 };
    },
    cues: [
      [0.02, () => snd.pup(0.8)],
      [0.44, () => (play(0.35, (g, t) => A.osc(g, t, 620, 0.09, 0.12, { w: 'sine', to: 980, a: 0.02 })), o.onWait?.())],
      [
        wait + 0.42,
        () => {
          snd.thump(1.3, line.out(at));
          E.shake = Math.max(E.shake, 0.22);
          o.onThump?.();
        },
      ],
    ],
  };
  return me;
}
/** a spool goes over the edge, its string runs up over a nail, and at the other end there is a small bell on a spring. All places in the row's coordinates */
export function bell(o: { spool: number[]; drop: number; nail: number[]; bell?: number[]; note?: number; onRing?: () => void }): Trick {
  const S = V(...(o.spool as [number, number, number])),
    N = V(...(o.nail as [number, number, number])),
    B = V(...((o.bell ?? o.nail) as [number, number, number])),
    spool = new THREE.Group(),
    ding = new THREE.Group(),
    G = 26;
  let line: DominoLine,
    out = V(),
    str: THREE.Mesh,
    ph = 0,
    amp = 0;
  const fall = 0.14 + Math.sqrt((2 * o.drop) / 9.8),
    hit = fall + 0.42,
    where = (t: number) => {
      const k = smooth(0, 0.14, t),
        f = Math.max(0, t - 0.14),
        y = Math.min(o.drop, 4.9 * f * f);
      return S.clone()
        .addScaledVector(out, 0.034 * k + Math.min(0.02, f * 0.12))
        .add(V(0, -y, 0));
    },
    geo = new THREE.BufferGeometry(),
    pos = new Float32Array((G * 2 + 1) * 4 * 3);
  const draw = (t: number) => {
    /* from the spool up to the nail and down to the bell; the jerk runs along it */
    const a = where(t).add(V(0, 0.02, 0)),
      P: THREE.Vector3[] = [];
    const slack = (1 - smooth(0.1, fall, t)) * 0.1;
    for (let i = 0; i <= G * 2; i++) {
      const k = i / (G * 2),
        up = k < 0.86,
        u = up ? k / 0.86 : (k - 0.86) / 0.14,
        p = up ? a.clone().lerp(N, u) : N.clone().lerp(ding.position.clone().add(V(0, 0.012, 0)), u),
        w = (t - fall) / 0.42 - k,
        pulse = t > fall && w > -0.06 && w < 0.1 ? Math.exp(-Math.pow(w * 26, 2)) * 0.03 : 0,
        hum = t > fall ? Math.sin(k * 40 - t * 60) * 0.004 * Math.exp(-(t - fall) * 2.2) : 0;
      if (up) p.addScaledVector(out, Math.sin(u * PI) * slack + pulse + hum);
      P.push(p);
    }
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      for (let j = 0; j < 4; j++) {
        const q = (j / 4) * TAU,
          r = 0.0013;
        pos.set([p.x + Math.cos(q) * r, p.y + (i > G * 1.72 ? Math.sin(q) * r * 0.2 : 0), p.z + Math.sin(q) * r], (i * 4 + j) * 3);
      }
    }
    geo.attributes.position && (geo.attributes.position.needsUpdate = true);
  };
  return {
    dur: hit + 2.6,
    lie: 1.25,
    build(l, _e, dir) {
      line = l;
      out = dir.clone();
      if (!o.bell) B.addScaledVector(out, 0.046).add(V(out.z * 0.014, -0.14, -out.x * 0.014));
      const b = new Builder();
      b.use(mat('wood', { rough: 0.7 }), '#d3a768');
      // prettier-ignore
      b.lathe(0, 0, 0, [[0, 0], [0.014, 0], [0.0145, 0.004], [0.009, 0.008], [0.009, 0.032], [0.0145, 0.036], [0.014, 0.04], [0, 0.04]], 16);
      b.use(mat(null, { rough: 0.9, key: 'thread' }), '#b8402e');
      // prettier-ignore
      b.lathe(0, 0, 0, [[0.0092, 0.0085], [0.0122, 0.011], [0.0126, 0.02], [0.0122, 0.029], [0.0092, 0.0315]], 16);
      b.build(spool);
      l.root.add(spool);
      const q = new Builder();
      q.use(mat(null, { rough: 0.24, metal: 0.92, key: 'brass', side: THREE.DoubleSide }), '#d9a942');
      // prettier-ignore
      q.lathe(0, -0.05, 0, [[0.031, 0], [0.0285, 0.004], [0.023, 0.014], [0.0205, 0.03], [0.016, 0.041], [0.006, 0.047], [0, 0.048]], 20);
      q.sphere(0, 0.0015, 0, 0.005, 0.005, 0.005, 8, 6);
      q.sphere(0, -0.052, 0, 0.0065, 0.0065, 0.0065, 8, 6);
      q.build(ding);
      ding.position.copy(B);
      l.root.add(ding);
      const n = new Builder();
      n.use(mat(null, { rough: 0.35, metal: 0.9, key: 'nail' }), '#6d6a66');
      /* it sticks out sideways, towards whoever looks */
      n.bar(N.x - out.z * 0.014, N.y, N.z + out.x * 0.014, N.x + out.z * 0.058, N.y, N.z - out.x * 0.058, 0.0028, 7);
      /* the spring it hangs on */
      const sp: number[][] = [];
      for (let i = 0; i <= 60; i++) {
        const k = i / 60,
          /* its upper end is bent round the nail */
          e = smooth(0.55, 1, k);
        sp.push([
          lerp(B.x, N.x, e) + Math.cos(k * TAU * 6) * 0.007 * (1 - k * 0.5),
          lerp(B.y + 0.004, N.y - 0.004, k),
          lerp(B.z, N.z, e) + Math.sin(k * TAU * 6) * 0.007 * (1 - k * 0.5),
        ]);
      }
      n.tube(sp, 0.0011, 4, false);
      n.build(l.root);
      const ix: number[] = [];
      for (let i = 0; i < G * 2; i++)
        for (let j = 0; j < 4; j++) {
          const a = i * 4 + j,
            c = i * 4 + ((j + 1) % 4);
          ix.push(a, c, a + 4, c, c + 4, a + 4);
        }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setIndex(ix);
      str = new THREE.Mesh(geo, glow('#e9dcc0', 0.5));
      str.frustumCulled = false;
      l.root.add(str);
      draw(0);
    },
    seek(t, dt) {
      const p = where(t);
      spool.position.copy(p);
      spool.rotation.set(0, 0, 0);
      if (t > 0.05) spool.rotateOnWorldAxis(V(out.z, 0, -out.x), Math.min(1.7, smooth(0.02, 0.2, t) * 0.7 + Math.max(0, t - 0.14) * 7));
      if (t > hit) {
        if (!amp) amp = 1;
        amp = Math.exp(-(t - hit) * 0.9);
        ph += dt * 17;
      } else amp = 0;
      ding.position.set(B.x, B.y - 0.014 * amp * Math.abs(Math.sin(ph * 0.6)), B.z);
      ding.rotation.set(Math.sin(ph) * 0.5 * amp, 0, Math.cos(ph * 0.83) * 0.34 * amp);
      draw(t);
    },
    view(t) {
      /* first the spool, then up the string as fast as the jerk, then the bell with everything that has fallen lying far below it */
      const k = smooth(fall - 0.1, hit - 0.05, t),
        side = V(-out.z, 0, out.x),
        near = 1 - 0.14 * smooth(hit, hit + 2.4, t);
      const a = where(Math.min(t, fall)).lerp(B, k * k),
        p = where(0)
          .addScaledVector(side, 0.4)
          .addScaledVector(out, 0.24)
          .setY(S.y + 0.09);
      // prettier-ignore
      p.lerp(B.clone().addScaledVector(out, 0.27 * near).addScaledVector(side, 0.15 * near).add(V(0, 0.17 * near, 0)), k);
      return { p, a, fov: 38, range: 0.42 };
    },
    cues: [
      [0.01, () => snd.clack(0.7)],
      [fall, () => play(0.8, (d, t) => (A.osc(d, t, 240, 0.06, 0.4, { w: 'triangle', to: 110 }), A.nz(d, t, 0.02, 0.3, { f: 1500, q: 1 })))],
      [fall + 0.03, () => play(0.5, (d, t) => A.osc(d, t, 330, 0.42, 0.1, { w: 'triangle', to: 1250, a: 0.02 }), { rev: 0.2 })],
      ...[0, 0.17, 0.33, 0.52, 0.74, 1.02, 1.4].map((q, i): [number, () => void] => [
        hit + q,
        () => {
          const v = 0.95 * Math.pow(0.68, i);
          play(v, (d, t) => A.bellAt(d, t, (o.note ?? 1661) * (i % 2 ? 1.006 : 1), 0.5, 1.7, false), { p: line.out(B), rev: 0.4, ref: 3 });
          if (!i) o.onRing?.();
        },
      ]),
    ],
  };
}

// ---- a whole course for a bare floor, about 4.6 by 2.4 metres: a double spiral, a stair of books, the skateboard, the dog, the string
/** a row that winds into itself and out again. Comes in and goes out along +x */
export function coil(cx: number, cz: number, R: number, turns: number, inner = 0.1): Way[] {
  const n = Math.round(turns * 10),
    w: Way[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * turns * TAU,
      r = lerp(R, inner, i / n);
    w.push([cx + Math.sin(a) * r, 0, cz + Math.cos(a) * r]);
  }
  return [...w, ...[...w].reverse().map(([x, , z]): Way => [2 * cx - x, 0, 2 * cz - z])];
}
const TITLES = [
  'BOATS AND HOW TO STAY IN THEM',
  'THE CARE OF STOVES',
  'COUNTY RAINFALL 1951-1974',
  'SMALL REPAIRS',
  'KNOTS',
  'A HISTORY OF GRAVEL',
  'WHO WROTE THIS?',
  'PIES OF THE UPPER LAKES',
  'BIRDS, PROBABLY',
  'YOUR FURNACE AND YOU',
];
let spines: THREE.Texture[] | null = null;
function spine(i: number) {
  if (!spines) {
    const C = [
      ['#6d3a2c', '#e8cf97'],
      ['#2f4f50', '#f0e4c8'],
      ['#8a6a34', '#2a1c10'],
      ['#5b3f56', '#e8d9b8'],
      ['#33533f', '#e9d8a0'],
      ['#9a4632', '#f4e6c4'],
    ];
    spines = TITLES.map((t, k) => {
      const [c, g] = canvas(1024, 96),
        [a, b] = C[k % C.length],
        r = rng(k + 4);
      g.fillStyle = a;
      g.fillRect(0, 0, 1024, 96);
      for (let j = 0; j < 90; j++) {
        g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.08)' : 'rgba(255,240,210,.06)';
        g.fillRect(r() * 1024, r() * 96, r.r(6, 90), r.r(1, 3));
      }
      g.fillStyle = b;
      for (const x of [40, 60, 950, 970]) g.fillRect(x, 0, 7, 96);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = k % 2 ? '800 50px Overpass,sans-serif' : '400 54px Caprasimo,Georgia,serif';
      g.fillText(t, 505, 52, 850);
      return canvasTex(c);
    });
  }
  return spines[i % spines.length];
}
/** one book lying flat, spine towards +z of the builder */
export function book(b: Builder, x: number, y: number, z: number, w: number, h: number, d: number, i: number) {
  const t = spine(i),
    c = ['#6d3a2c', '#2f4f50', '#8a6a34', '#5b3f56', '#33533f', '#9a4632'][(i % TITLES.length) % 6],
    cov = mat(null, { rough: 0.7, key: 'bookcloth' }),
    th = Math.min(0.003, h * 0.14);
  b.use(cov, c);
  b.box(x, y, z, w, th, d, { r: 0.001 });
  b.box(x, y + h - th, z, w, th, d, { r: 0.001 });
  b.use(mat('kraft', { rough: 1 }), '#f1e6cc');
  b.box(x, y + th, z - 0.003, w - 0.008, h - th * 2, d - 0.008);
  b.use(cov, c);
  b.box(x, y, z + d / 2 - 0.003, w, h, 0.006, { r: 0.0025 });
  b.use(mat(null, { map: t, rough: 0.7, key: 'spine' + (i % TITLES.length) }));
  b.pic(x, y + h / 2, z + d / 2 + 0.0006, w * 0.985, h * 0.94);
}
/** the course in the picture book: see `?try=domino`. Give `at` and `yaw` to lay it somewhere else */
export function COURSE(
  o: { onWait?: () => void; onThump?: () => void; onRing?: () => void; dog?: TailDog; at?: [number, number, number]; yaw?: number } = {},
): LineData {
  const Cx = -1.5,
    Cz = 0.02,
    R = 0.42,
    z0 = Cz - R,
    H = 0.027,
    x0 = -0.98,
    N = 6,
    D = 0.1,
    top = N * H,
    plat = x0 + N * D,
    ramp = plat + 0.62,
    foot = ramp + 0.86;
  const up: Way[] = [];
  for (let i = 0; i < N; i++) up.push([x0 + i * D, (i + 1) * H, z0]);
  const c = coil(Cx, Cz, R, 1.25, 0.09);
  return {
    at: o.at,
    yaw: o.yaw,
    // prettier-ignore
    legs: [
      { way: [[-2.0, 0, Cz + R], ...c, ...up, [plat + 0.06, top, z0]], view: 'above', then: board({ from: [plat + 0.4, 0, z0], to: [1.52, 0, z0], top: ramp - (plat + 0.4), foot: foot - (plat + 0.4), rise: top + 0.004 }) },
      { way: [[1.752, 0, z0], [1.98, 0, z0], [2.24, 0, -0.16], [2.24, 0, 0.18], [2.0, 0, 0.42], [1.2, 0, 0.42]], view: 'ahead', then: tail({ at: [1.12, 0, 0.66], yaw: 0, dog: o.dog, onWait: o.onWait, onThump: o.onThump }) },
      { way: [[1.03, 0, 0.42], [0.62, 0, 0.42], [0.3, 0, 0.56], [0.0, 0, 0.42], [-0.22, 0.027, 0.42], [-0.32, 0.054, 0.42], [-0.43, 0.054, 0.42]], view: 'chase', then: bell({ spool: [-0.462, 0.054, 0.42], drop: 0.054, nail: [-0.55, 1.34, 0.42], onRing: o.onRing }) },
    ],
  };
}
/** what stands around the course: books, the ramp, a post for the bell */
export function props(l: DominoLine) {
  const b = new Builder(),
    r = rng(8),
    Cz = 0.02,
    z0 = Cz - 0.42,
    H = 0.027,
    x0 = -0.98,
    N = 6,
    D = 0.1,
    top = N * H,
    plat = x0 + N * D;
  for (let i = 0; i < N; i++)
    for (let k = i; k < N; k++) {
      /* every step is a pile of its own, two books deep so that nothing wobbles */
      const x = x0 + k * D + D / 2 + r.r(-0.002, 0.002);
      b.at(x, 0, z0 + r.r(-0.004, 0.004), k % 2 ? PI : 0, () => book(b, 0, i * H, 0, D - 0.003, H - 0.0006, 0.19 + r.r(0, 0.03), k + i * 3));
    }
  /* the ramp: two sides cut from an old door, a sheet of plywood bent over them */
  const W = 0.31,
    p0 = plat + 0.002,
    x1 = plat + 0.62,
    L = 0.86,
    ply = mat('wood', { rough: 0.55 }),
    // prettier-ignore
    prof: number[][] = [[p0, 0], [x1 + L, 0]];
  for (let i = 12; i >= 0; i--) prof.push([x1 + (i / 12) * L, top * (1 - i / 12) * (1 - i / 12) + 0.0005]);
  prof.push([p0, top]);
  b.use(mat('plank', { rough: 0.9 }), '#7f9a8c');
  for (const s of [-1, 1]) b.prism(prof, z0 + s * W * 0.5 - (s > 0 ? 0.018 : 0), z0 + s * W * 0.5 + (s > 0 ? 0 : 0.018));
  b.use(ply, '#c99a5c');
  b.surf(
    20,
    1,
    (u, v) => {
      const x = lerp(p0, x1 + L, u),
        k = clamp((x - x1) / L);
      return [x, top * (x < x1 ? 1 : (1 - k) * (1 - k)) + 0.005, z0 + (v - 0.5) * (W + 0.02)];
    },
    { flip: true, us: 1.5, vs: 0.4 },
  );
  b.use(mat(null, { rough: 0.35, metal: 0.8, key: 'nail' }), '#6d6a66');
  for (const x of [p0 + 0.02, x1 - 0.02, x1 + 0.3, x1 + 0.62])
    for (const s of [-1, 1]) {
      const k = clamp((x - x1) / L);
      b.cyl(x, top * (x < x1 ? 1 : (1 - k) * (1 - k)) + 0.005, z0 + s * (W / 2 - 0.008), 0.0035, 0.0035, 0.0008, 8);
    }
  /* two flat books under the spool, and the post */
  b.at(-0.27, 0, 0.42, 0, () => book(b, 0, 0, 0, 0.1, H - 0.0006, 0.17, 4));
  b.at(-0.385, 0, 0.42, 0, () => (book(b, 0, 0, 0, 0.126, H - 0.0006, 0.18, 9), book(b, 0, H, 0, 0.126, H - 0.0006, 0.17, 0)));
  b.use(mat('plank', { rough: 0.9 }), '#8a6a4a');
  b.box(-0.55, 0, 0.53, 0.11, 2.2, 0.11, { r: 0.006 });
  b.build(l.root);
  l.root.traverse((m: any) => m.isMesh && m !== l.mesh && (m.receiveShadow = true));
}

// ---- the push
/** a hand with one finger out, along +z. For the first piece of a row, a doorbell, a button that says do not */
export function pointing(who = 'june') {
  const s = SKIN[who] || SKIN.june,
    c = SLEEVE[who] || SLEEVE.june,
    skin = mat(null, { rough: 0.55, skin: true, rim: 0.7, key: 'handskin' }),
    b = new Builder(),
    g = new THREE.Group();
  b.use(skin, s.c);
  const f = (p: number[][], r0: number, r1: number) => {
    b.tube(p, (t) => lerp(r0, r1, t), 10, false);
    const e = p[p.length - 1];
    b.sphere(e[0], e[1], e[2], r1, r1, r1, 10, 8);
  };
  // prettier-ignore
  f([[0.001, 0.004, -0.086], [0, 0.0075, -0.058], [0, 0.0062, -0.032], [0, 0.0005, -0.0058]], 0.0076, 0.0058);
  // prettier-ignore
  f([[0.0145, 0.005, -0.088], [0.0145, 0.006, -0.056], [0.0145, -0.008, -0.044], [0.0145, -0.019, -0.054], [0.0145, -0.017, -0.07]], 0.0078, 0.0064);
  // prettier-ignore
  f([[0.0285, 0.003, -0.09], [0.0285, 0.004, -0.06], [0.0285, -0.01, -0.049], [0.0285, -0.019, -0.059], [0.0285, -0.017, -0.073]], 0.0074, 0.006);
  // prettier-ignore
  f([[0.041, 0, -0.092], [0.041, 0, -0.067], [0.041, -0.011, -0.057], [0.041, -0.018, -0.066], [0.041, -0.016, -0.077]], 0.0066, 0.0052);
  // prettier-ignore
  f([[-0.012, -0.007, -0.105], [-0.0125, -0.013, -0.078], [-0.001, -0.021, -0.058], [0.015, -0.0245, -0.052]], 0.0092, 0.0068);
  b.sphere(0.018, -0.003, -0.102, 0.0315, 0.0165, 0.031, 16, 10);
  // prettier-ignore
  b.tube([[0.016, -0.003, -0.115], [0.014, -0.003, -0.15], [0.012, -0.004, -0.19]], (t) => 0.021 - 0.002 * t, 14, false);
  b.use(mat(null, { rough: 0.3, key: 'handnail' }), s.nail);
  b.push().t(0, 0.0048, -0.0052).rx(0.22);
  b.sphere(0, 0, 0, 0.004, 0.0017, 0.0054, 8, 6);
  b.pop();
  const wool = mat('fabric', { rough: 1, fuzz: 0.8 }),
    st = c.stripes || [];
  b.use(wool, c.c);
  // prettier-ignore
  b.tube([[0.013, -0.003, -0.143], [0.012, -0.0035, -0.17], [0.01, -0.006, -0.26], [0.004, -0.016, -0.46]], (t) => (t < 0.02 ? 0.026 : 0.031 + 0.012 * t), 18, true);
  st.forEach((q, i) => {
    b.col(q);
    const z = -0.182 - i * 0.0155;
    // prettier-ignore
    b.tube([[0.0118, -0.0036, z], [0.0115, -0.0038, z - 0.0105]], 0.0329 + i * 0.0004, 18, false);
  });
  b.build(g);
  g.traverse((m: any) => m.isMesh && (m.castShadow = true));
  return g;
}
/** hold: the piece leans, further and further. Let go too soon and it rocks back onto its feet */
class Push {
  k = 0;
  back = 0;
  tries = 0;
  bot = 0;
  t = 0;
  private held = false;
  private was = false;
  private ph = 0;
  private res: ((v: number) => void) | null = null;
  private fn = (dt: number) => this.tick(dt);
  private el = document.createElement('div');
  constructor(
    private line: DominoLike,
    private hand: THREE.Object3D,
    private from: THREE.Vector3,
    private dir: THREE.Vector3,
    private onTry?: (k: number) => void,
  ) {
    this.el.style.cssText = 'position:absolute;inset:0;pointer-events:auto;touch-action:none;cursor:pointer';
    this.el.onpointerdown = (e) => {
      this.held = true;
      if (e.pointerType !== 'mouse') E.input.dev = 'touch';
      this.el.setPointerCapture(e.pointerId);
      A.unlock();
    };
    this.el.onpointerup = this.el.onpointercancel = () => (this.held = false);
  }
  run() {
    ui.mini(this.el, helpFor([['use', 'Hold on: push']], [['use', 'Hold on: push']], [['Hold', 'Push']]), 'low');
    E.hooks.push(this.fn);
    return new Promise<number>((r) => (this.res = r));
  }
  auto() {
    this.bot = 1;
  }
  hint() {
    return 'Keep pushing until it goes over.';
  }
  stop() {
    E.hooks = E.hooks.filter((h) => h !== this.fn);
    ui.mini(null);
  }
  private tick(dt: number) {
    if (E.paused) return;
    this.t += dt;
    const on = this.held || E.input.down.has('use') || !!this.bot;
    if (on) this.k = Math.min(1, this.k + dt * (this.k < 0.3 ? 1.15 : 0.62));
    else {
      if (this.was && this.k > 0.32) {
        /* not this time */
        this.tries++;
        this.back = (this.k - 0.3) / 0.7;
        this.ph = 0;
        if (!this.line.lean) this.line.wobble?.(0, this.back);
        this.onTry?.(this.tries);
      }
      this.k = damp(this.k, 0, 7, dt);
    }
    this.was = on;
    const lean = on ? clamp((this.k - 0.3) / 0.7) : 0;
    if (this.back > 0.02) {
      const a = Math.cos(this.ph);
      this.ph += dt * (13 + 9 * (1 - this.back));
      if (a * Math.cos(this.ph) < 0) snd.tick(0.5 * this.back, this.from);
      this.back = damp(this.back, 0, 3.4, dt);
      /* it cannot lean backwards against nothing, so it only knocks */
      this.line.lean?.(Math.max(0, Math.cos(this.ph)) * this.back * 0.8);
    } else this.line.lean?.(lean * (1 + 0.03 * Math.sin(this.t * 40)));
    const reach = lerp(-0.042, 0.0, smooth(0, 0.3, this.k)) + lean * 0.0105,
      idle = 0.004 * Math.sin(this.t * 1.9);
    this.hand.position.copy(this.from).addScaledVector(this.dir, reach + (this.k < 0.05 ? idle : 0));
    this.hand.position.y += 0.003 * Math.sin(this.t * 2.3) * (1 - this.k);
    if (this.k >= 1) {
      const r = this.res;
      this.res = null;
      r?.(this.tries);
    }
  }
}
/** a camera that stands somewhere. Without `look` it turns after the piece that is just falling */
export interface Stand {
  from: THREE.Vector3 | number[];
  look?: THREE.Vector3 | number[];
  fov?: number;
}
export interface DominoRunO {
  /** whose finger */
  who?: string;
  /** no push: it goes by itself */
  push?: boolean;
  /** seconds the camera stays when all is still again (1.2, or 4 for a row with a camera of its own, which has something to show at the end) */
  stay?: number;
  /** from piece number i on, look at it like this: one of the views, a camera of your own, or null = as it would have done by itself */
  cuts?: [i: number, how: View | Stand | null][];
  onTry?: (tries: number) => void;
  onPush?: () => void;
  /** every piece as it is hit: its number from 0, how many there are, where */
  onStep?: (i: number, n: number, p: THREE.Vector3) => void;
  /** the row is a quarter, a half, three quarters down */
  onPart?: (k: 0.25 | 0.5 | 0.75) => void;
  /** the last piece is down (before its trick, if it has one) */
  onLast?: () => void;
}
export interface DominoRunR {
  /** how many fell, how often the first one rocked back, how long it took */
  n: number;
  tries: number;
  secs: number;
  /** false: it stopped short, because the last piece is missing */
  whole: boolean;
}
const UP = V(0, 1, 0);
/**
 * The first of these views that has nothing right in front of the lens, or the one that has least. It looks at everything that is drawn there: a
 * folded card on the floor is nothing one could bump into, but from behind it one sees nothing else. Takes some milliseconds, so once, at a cut
 */
function clearest(scene: THREE.Object3D, views: THREE.Vector3[], look: THREE.Vector3, fov: number, floor: number) {
  const all = new THREE.Box3().setFromPoints([...views, look]).expandByScalar(0.12),
    box = new THREE.Box3(),
    inv = new THREE.Matrix4(),
    tri: THREE.Vector3[] = [];
  scene.traverseVisible((o) => {
    const m = o as THREE.InstancedMesh,
      g = m.geometry;
    if (!m.isMesh || m.isInstancedMesh || (m.material as THREE.Material).depthWrite === false) return;
    if (!g.boundingBox) g.computeBoundingBox();
    if (!box.copy(all).applyMatrix4(inv.copy(m.matrixWorld).invert()).intersectsBox(g.boundingBox!)) return;
    const p = g.attributes.position,
      ix = g.index,
      { min, max } = box,
      out = (a: number, b: number, c: number, lo: number, hi: number) => (a < lo && b < lo && c < lo) || (a > hi && b > hi && c > hi);
    for (let i = 0, n = ix ? ix.count : p.count; i < n; i += 3) {
      const a = ix ? ix.getX(i) : i,
        b = ix ? ix.getX(i + 1) : i + 1,
        c = ix ? ix.getX(i + 2) : i + 2;
      if (out(p.getX(a), p.getX(b), p.getX(c), min.x, max.x)) continue;
      if (out(p.getY(a), p.getY(b), p.getY(c), min.y, max.y)) continue;
      if (out(p.getZ(a), p.getZ(b), p.getZ(c), min.z, max.z)) continue;
      for (const k of [a, b, c]) tri.push(V().fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld));
    }
  });
  const ray = new THREE.Ray(),
    hit = V(),
    x = V(),
    y = V(),
    z = V(),
    e = Math.tan((fov * PI) / 360),
    shut = (f: THREE.Vector3) => {
      const far = 0.7 * f.distanceTo(look);
      let n = 0;
      z.subVectors(look, f).normalize();
      x.crossVectors(z, UP).normalize();
      y.crossVectors(x, z);
      for (let i = 0; i < 35; i++) {
        const u = ((i % 7) / 3 - 1) * 0.92 * e * E.cam.aspect,
          v = (Math.floor(i / 7) / 2 - 1) * 0.92 * e;
        ray.set(f, V().copy(z).addScaledVector(x, u).addScaledVector(y, v).normalize());
        for (let k = 0; k < tri.length; k += 3)
          if (ray.intersectTriangle(tri[k], tri[k + 1], tri[k + 2], false, hit) && hit.y > floor + 0.012 && hit.distanceTo(f) < far) {
            n++;
            break;
          }
      }
      return n;
    };
  let best = 0,
    least = 99;
  for (const [i, f] of views.entries()) {
    const n = shut(f);
    if (n < least) ((least = n), (best = i));
    if (n < 2) break;
  }
  return best;
}
/** somebody's finger, one push, and the camera goes with it. Works with a `DominoLine` or with any row that has `pts` and `run` */
export async function dominoRun(s: Dir, line: DominoLike, o: DominoRunO = {}): Promise<DominoRunR> {
  const own = line instanceof DominoLine ? line : null,
    P = line.pts,
    n = P.length,
    hand = pointing(o.who),
    dir = V()
      .subVectors(P[Math.min(3, n - 1)], P[0])
      .setY(0)
      .normalize(),
    h = own?.h ?? line.tall ?? 0.085,
    // prettier-ignore
    tip = P[0].clone().addScaledVector(dir, -h * 0.09).add(V(0, h * 0.76, 0));
  let tries = 0,
    i0 = 0,
    fr = 0,
    done = false,
    whole = true,
    t = 0,
    secs = 0;
  const cam = { p: V(), a: V(), fov: 36, range: 0.6 },
    want = { p: V(), a: V(), fov: 36, range: 0.6 },
    hid = new Set<THREE.Object3D>();
  let key = '',
    ride: DominoRide | null = null;
  const side = V(dir.z, 0, -dir.x);
  const aim = (cut: string, dt: number, v = 5) => {
    if (cut !== key) {
      key = cut;
      cam.p.copy(want.p);
      cam.a.copy(want.a);
      cam.fov = want.fov;
    }
    const k = 1 - Math.exp(-v * dt);
    cam.p.lerp(want.p, k);
    cam.a.lerp(want.a, k);
    cam.fov = damp(cam.fov, want.fov, v, dt);
    cam.range = want.range;
  };
  /** a row that is only points: the same places, without knowing about its legs */
  const q = V(),
    rail = (i: number, leg: number, to: THREE.Vector3) => {
      if (own) return own.rail(i, leg, to);
      const k = clamp(i, 0, n - 1),
        a = Math.floor(k);
      return to.lerpVectors(P[a], P[Math.min(n - 1, a + 1)], k - a);
    },
    per = own?.step ?? Math.max(0.02, P[0].distanceTo(P[Math.min(n - 1, 10)]) / 10),
    m = (x: number) => x / per;
  /** which way the row goes at f, on the map */
  const way = (f: number, leg: number) =>
    rail(f + 5, leg, V())
      .sub(rail(f - 5, leg, V()))
      .setY(0)
      .normalize();
  /** where the camera would like to be for a view of piece f. `az`: from which side it looks down */
  const from = (v: View, f: number, leg: number, az = 0) => {
    const at = rail(f, leg, V()),
      d = way(f, leg),
      l = V(d.z, 0, -d.x),
      a = at.clone();
    let p: THREE.Vector3;
    if (v === 'above') {
      a.y += h * 0.3;
      p = at.clone().add(V(Math.sin(az) * 0.62, 1.12, Math.cos(az) * 0.62));
    } else if (v === 'side' || v === 'right') {
      const k = v === 'right' ? -1 : 1;
      p = at.clone().addScaledVector(l, k * (0.36 + h)).addScaledVector(d, -0.12); // prettier-ignore
      p.y += 0.07 + h;
      a.addScaledVector(d, 0.07).y += h * 0.35;
    } else {
      const r = v === 'chase' ? -1 : 1;
      p = rail(f + r * m(r < 0 ? 0.27 + h : 0.36 + h), leg, V()).addScaledVector(l, 0.03 + h * 0.75);
      p.y = Math.max(p.y, at.y) + (r < 0 ? 0.08 + h * 1.5 : 0.055 + h);
      if (r < 0) rail(f + m(0.12), leg, a);
      a.y += h * 0.4;
    }
    return { p, a };
  };
  /** how far one sees from a towards p before something is in the way, as a part of the whole */
  const free = (a: THREE.Vector3, p: THREE.Vector3) => {
    const d = V().subVectors(p, a),
      l = d.length();
    return clamp((s.w.phys.ray(a, d.divideScalar(l || 1), l + 0.12, true) - 0.12) / (l || 1));
  };
  /**
   * In a room full of things the best view is the one that has nothing in front of it for the next second and a half. A foreign row is cut up by
   * length: each part begins with another wish, and takes the first view that works
   */
  let held: { v: View; az: number } = { v: 'chase', az: 0 },
    hold = 0,
    part = -1,
    cut: [number, View | Stand | null] | undefined;
  const TURN: View[] = ['chase', 'above', 'side', 'ahead', 'above', 'right', 'chase', 'ahead'];
  const choose = (f: number, first?: View) => {
    const list = first ? [first, ...TURN] : [...TURN.slice(part % TURN.length), ...TURN];
    let best = held,
      top = -1;
    for (const [i, v] of list.entries()) {
      for (const az of v === 'above' ? [0, 1, 2, 3, 4, 5, 6, 7].map((k) => (k * PI) / 4) : [0]) {
        let e = 1;
        for (const k of [0, 9, 18, 27]) {
          const { p, a } = from(v, Math.min(n - 1, f + k), 0, az);
          e = Math.min(e, free(a, p));
        }
        const c = e - i * 0.012 - (v === held.v ? 0.12 : 0);
        if (c > top) ((top = c), (best = { v, az }));
      }
      if (top > 0.9) break;
    }
    held = best;
  };
  /** an upright phone sees less to the left and the right, so it gets a wider lens */
  const wide = () => (E.cam.aspect < 1 ? clamp(1.25 / E.cam.aspect, 1, 1.9) : 1);
  /** where one stands to see the finger: from the left or the right, low or, if something is in the way, from higher up */
  const START = [[1, 0.17, 0.185, 0.118], [-1, 0.17, 0.185, 0.118], [1, 0.16, 0.17, 0.2], [-1, 0.16, 0.17, 0.2]], // prettier-ignore
    z = h / 0.06,
    begin = ([r, b, w, y]: number[], k = 0) =>
      V(0, y * z, 0)
        .add(P[0])
        .addScaledVector(dir, (-b - 0.03 * k) * z)
        .addScaledVector(side, r * w * z),
    st =
      START[
        clearest(
          s.w.scene,
          START.map((x) => begin(x)),
          P[0].clone().addScaledVector(UP, h * 0.5),
          34 * wide(),
          P[0].y,
        )
      ];
  const spot = (dt: number) => {
    if (t <= 0) {
      /* before: behind the finger, and the whole row waits */
      want.p.copy(begin(st, smooth(0, 9, -t)));
      want.a
        .copy(P[0])
        .addScaledVector(dir, 0.012)
        .add(q.set(0, h * 0.5, 0));
      want.fov = 34;
      want.range = 0.3 * z;
      aim('start', dt);
      return;
    }
    const now = own?.now(),
      leg = now?.i ?? 0;
    fr = own ? own.front() : Math.min(n - 1, Math.max(fr, damp(fr, i0, 9, dt)));
    const f = fr;
    if (now?.trick) {
      const v = now.trick.view(now.u);
      want.p.copy(own!.out(v.p));
      want.a.copy(own!.out(v.a));
      want.fov = v.fov;
      want.range = v.range ?? 0.6;
      aim('trick' + leg, dt, 9);
      return;
    }
    if (ride) ride.step(dt);
    if (t < (ride ? 0.45 : 1.1)) {
      want.p
        .copy(P[0])
        .addScaledVector(dir, -0.17)
        .addScaledVector(side, 0.2 * st[0])
        .add(q.set(0, 0.17 + 0.05 * t, 0));
      rail(f, leg, q);
      want.a.copy(q).add(V(0, h * 0.4, 0));
      want.range = 0.5;
      aim('start', dt, 3);
      return;
    }
    rail(f, leg, q);
    const c = o.cuts?.filter((x) => f >= x[0]).pop(),
      told = c?.[1];
    if (told && typeof told !== 'string') {
      const v3 = (x: THREE.Vector3 | number[]) => (Array.isArray(x) ? V(x[0], x[1], x[2]) : x);
      want.p.copy(v3(told.from));
      want.a.copy(told.look ? v3(told.look) : q);
      want.fov = told.fov ?? 40;
      want.range = 1.2;
      cut = c;
      hold = 0;
      aim('cut' + c![0], dt, 4);
      return;
    }
    if (ride && !told) {
      /* it comes away from the finger without a cut, and then it is that camera */
      want.p.copy(ride.p);
      want.a.copy(ride.a);
      want.fov = ride.fov;
      want.range = ride.range ?? 0.6;
      const back = key.startsWith('cut') || key.startsWith('part');
      if (back) (cam.p.copy(want.p), cam.a.copy(want.a));
      key = 'ride';
      cut = undefined;
      aim('ride', dt, back ? 60 : 3 + 40 * smooth(0.45, 2.2, t));
      return;
    }
    if (!own || told) {
      hold -= dt;
      const k = Math.floor((f / n) * 7);
      if (c !== cut || (hold <= 0 && k !== part)) {
        cut = c;
        part = k;
        hold = 1.7;
        choose(f, (told as View) || (f / n > 0.87 ? 'chase' : undefined));
      }
      const { p, a } = from(held.v, f, leg, held.az),
        e = free(a, p);
      /* something is in the way after all: nearer */
      if (e < 0.98) p.lerpVectors(a, p, Math.max(0.3, e));
      want.p.copy(p);
      want.a.copy(a);
      want.fov = held.v === 'above' ? 46 : 42;
      want.range = held.v === 'above' ? 1.2 : 0.5;
      aim(`part${part}${held.v}`, dt, held.v === 'above' ? 2.6 : 4.5);
      return;
    }
    let v: View = now!.l.view;
    if (v === 'above') {
      /* climbing: come down and look at it */
      const y = own.loc[Math.min(now!.l.b, Math.round(f + 9))].p.y - own.loc[now!.l.a].p.y;
      if (y > 0.02) v = 'right';
    }
    if (v === 'above') {
      const c = V(),
        l = now!.l;
      let k = 0;
      for (let i = l.a; i <= Math.min(l.b, l.a + 150); i += 4) {
        c.add(P[i]);
        k++;
      }
      c.divideScalar(k || 1).lerp(q, 0.22);
      const w = t * 0.09 + 0.4;
      want.p.copy(c).add(V(Math.sin(w) * 0.32, 1.55 - 0.012 * t, Math.cos(w) * 0.32));
      want.a.copy(c);
      want.fov = 42;
      want.range = 1.4;
      aim('above' + leg, dt, 2.2);
    } else {
      const { p, a } = from(v, f, leg);
      want.p.copy(p);
      want.a.copy(a);
      want.fov = 38;
      want.range = v === 'side' || v === 'right' ? 0.5 : 0.45;
      aim(v + leg, dt, 4.5);
    }
  };
  const late = (dt: number) => {
    if (!E.cine) return;
    if (t > 0) t += dt;
    else t -= dt;
    spot(dt);
    const c = E.cam;
    c.position.copy(cam.p);
    c.up.copy(UP);
    c.lookAt(cam.a);
    c.fov = cam.fov * wide();
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    E.aim.copy(cam.a);
    E.post.p.dof = 0.8;
    E.post.p.focus = cam.p.distanceTo(cam.a);
    E.post.p.range = cam.range;
    /* whoever stands where the camera goes through is not there for a moment */
    for (const a of s.w.actors) {
      const g = (a as { root?: THREE.Object3D }).root;
      if (!g) continue;
      const near = Math.hypot(g.position.x - cam.p.x, g.position.z - cam.p.z) < 0.4 && Math.abs(g.position.y + 0.8 - cam.p.y) < 1.1;
      if (near && g.visible) (hid.add(g), (g.visible = false));
      else if (!near && hid.delete(g)) g.visible = true;
    }
  };
  try {
    await s.cut(async () => {
      /* a shot for the engine to hold on to; the camera itself is moved by `late` */
      spot(0);
      s.bg(s.shot({ from: cam.p, look: cam.a, fov: 36, dur: 999, hand: 0 }));
      E.late.push(late);
      if (o.push !== false) {
        s.w.scene.add(hand);
        hand.position.copy(tip);
        hand.lookAt(tip.clone().add(dir));
        hand.rotateX(0.2);
        hand.rotateZ(-0.18);
        if (!s.skipping) tries = await s.mini(new Push(line, hand, tip, dir, o.onTry));
      }
      o.onPush?.();
      ride = line.ride?.() ?? null;
      t = 0.001;
      let part = 1,
        away = 0,
        next = 0,
        open = true;
      const step = (i: number, p: THREE.Vector3) => {
        next = i + 1;
        i0 = i;
        ride?.hit(i);
        o.onStep?.(i, n, p);
        for (; part < 4 && i >= (n * part) / 4; part++) o.onPart?.((part / 4) as 0.25);
        if (i === n - 1) o.onLast?.();
      };
      const off = s.hook((dt) => {
        secs += done ? 0 : dt;
        away += dt;
        hand.position.addScaledVector(dir, -dt * smooth(0.05, 0.7, away) * 0.5).add(q.set(0, dt * 0.05, 0));
        if (away > 1.2) hand.removeFromParent();
      });
      const all = Promise.resolve(line.run((i, _n, p) => open && step(i, p))).then((r) => {
        /* somebody who has skipped it has his answer already */
        if (open && r === false) whole = false;
        done = true;
      });
      s.bg(all);
      await s.until(() => done || s.skipping || s.fast);
      if (!done) {
        /* a row that cannot be hurried goes on by itself; nobody has to hear about it any more */
        open = false;
        whole = line.finish?.() !== false;
        while (next < n) step(next, P[next]);
      }
      off();
      await s.wait(o.stay ?? (ride && whole ? 4 : 1.2));
    });
  } finally {
    hand.removeFromParent();
    E.late = E.late.filter((f) => f !== late);
    for (const g of hid) g.visible = true;
  }
  return { n, tries, secs: Math.round(secs * 10) / 10, whole: whole && own?.whole !== false };
}
