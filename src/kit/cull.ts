// Draws of a large level only what can be seen.
//
// What does not move is merged: one piece for each material, because every piece is a draw call. But a piece that lies all over town is sent to the card
// whole, however little of it is in view. Here every piece keeps its one call, and its triangles are sorted into squares. Before a picture is taken the
// squares in view are written into the piece's list of triangles, the near ones first, and those whose shadow can fall into the picture for the
// shadow's turn; the rest stays out. Small things stay out from further away, when they would be a point or two wide.
//
//     w.build();
//     cull(w);          // the last thing a level does. From then on nobody may move what `w.b` has made, or change its list of triangles
//
// Nothing looks different and nobody has to know: each picture asks for itself (the street, the puddle, the first one behind the black), and a camera that
// is not one of ours gets everything. A level that uses this can take `new World()` without a map square: the squares here do the same work for no calls.
import * as THREE from 'three';
import { E } from '../core/engine';
import type { World } from '../core/world';
import { clamp, PI, TAU } from '../core/util';
const all = new WeakMap<World, Cull>();
export const cullOf = (w: World) => all.get(w);
/** `cell`: how large the squares are, in metres */
export function cull(w: World, cell = 16) {
  const c = new Cull(w, cell);
  all.set(w, c);
  w.scene.updateMatrixWorld(true);
  w.scene.traverse((o) => c.add(o as THREE.Mesh));
  return c;
}
/** how far off a thing is still drawn, in steps, so that things of about the same size stay together */
const STEPS = [30, 45, 60, 80, 110, 160, 240, 1e6],
  /** the camera may go this far, and turn this much, before anybody looks again */ STEP = 2.5,
  TURN = 0.09,
  /** numbers kept for each run: middle, radius on the map, radius, how far */ N = 6,
  still = new THREE.Matrix4();
interface Piece {
  o: THREE.Mesh;
  /** every triangle there is, sorted into runs */
  src: Uint16Array | Uint32Array;
  ix: THREE.BufferAttribute;
  /** where each run begins, how long it is, and where it lies */
  a: Uint32Array;
  n: Uint32Array;
  s: Float32Array;
  /** 1: in view, 2: its shadow may be. And how near, for the order */
  f: Uint8Array;
  near: Uint8Array;
  /** only ever a shadow (kit/shade.ts) */
  ghost: boolean;
  main: [number, number];
  dark: [number, number];
  /** what the mesh wanted to do before it is drawn */
  own?: THREE.Mesh['onBeforeRender'];
}
export class Cull {
  private all = new Map<THREE.Mesh, Piece>();
  /** what was looked at last: x, y, z, direction, half the angle, and the lights that throw shadows */
  private was = new Float64Array(16).fill(1e9);
  private now = new Float64Array(16);
  private lean = (E.q?.dens ?? 1) < 0.6;
  constructor(
    w: World,
    private cell: number,
  ) {
    const s = w.scene,
      was = s.onBeforeRender;
    s.onBeforeRender = (...a: any[]) => {
      (was as any).apply(s, a);
      this.look(a[2]);
    };
  }
  /**
   * One more mesh that stays where it is. It has to be built in the coordinates of the level, with a list of triangles of its own.
   * `geometry.userData.far`: one number for each corner, how far off it is drawn at most; 0 leaves it to its size
   */
  add(o: THREE.Mesh) {
    const g = o.geometry as THREE.BufferGeometry | undefined;
    if (!o.isMesh || !g?.index || (o as any).isInstancedMesh || (o as any).isSkinnedMesh || (g as any).isInstancedBufferGeometry) return;
    if (o.matrixAutoUpdate || Array.isArray(o.material) || !o.matrixWorld.equals(still) || o.userData.lake) return;
    const was = g.index.array,
      p = g.attributes.position.array as Float32Array,
      hint = g.userData.far as ArrayLike<number> | undefined,
      T = was.length / 3,
      { cell, lean } = this,
      /* metres of distance for each metre of size, and what even the smallest thing gets */
      K = lean ? 550 : 900,
      LEAST = lean ? 28 : 40,
      run = new Int32Array(T),
      ids = new Map<number, number>(),
      n: number[] = [];
    let last = -1,
      lastRun = 0;
    const square = (v: number) => clamp(Math.floor(v / cell) + 64, 0, 127),
      into = (t: number, x: number, z: number, step: number) => {
        const k = (square(x) * 128 + square(z)) * 8 + step;
        if (k !== last) {
          last = k;
          const i = ids.get(k);
          if (i === undefined) (ids.set(k, (lastRun = n.length)), n.push(0));
          else lastRun = i;
        }
        run[t] = lastRun;
        n[lastRun]++;
      };
    /* what hangs together is one thing: a new one begins with a triangle that uses no corner seen so far */
    for (let a = 0, t = 0, top = -1; a < T; a = t) {
      let x0 = 1e9,
        y0 = 1e9,
        z0 = 1e9,
        x1 = -1e9,
        y1 = -1e9,
        z1 = -1e9,
        far = 1e6;
      for (; t < T; t++) {
        const i = was[t * 3],
          j = was[t * 3 + 1],
          k = was[t * 3 + 2];
        if (t > a && Math.min(i, j, k) > top) break;
        top = Math.max(top, i, j, k);
        for (let c = 0; c < 3; c++) {
          const v = was[t * 3 + c] * 3;
          x0 = Math.min(x0, p[v]);
          x1 = Math.max(x1, p[v]);
          y0 = Math.min(y0, p[v + 1]);
          y1 = Math.max(y1, p[v + 1]);
          z0 = Math.min(z0, p[v + 2]);
          z1 = Math.max(z1, p[v + 2]);
        }
        if (hint?.[i]) far = Math.min(far, hint[i]);
      }
      const dx = x1 - x0,
        dy = y1 - y0,
        dz = z1 - z0,
        /* the longest side does not count: a wire is thin however long it is */
        size = dx + dy + dz - Math.max(dx, dy, dz) - Math.min(dx, dy, dz);
      far = Math.min(far, Math.max(LEAST, size * K));
      let step = 0;
      while (STEPS[step] < far) step++;
      if (t - a < 3 || Math.max(dx, dz) < cell) for (let q = a; q < t; q++) into(q, (x0 + x1) / 2, (z0 + z1) / 2, step);
      else
        for (let q = a; q < t; q++) {
          const i = was[q * 3] * 3,
            j = was[q * 3 + 1] * 3,
            k = was[q * 3 + 2] * 3;
          into(q, (p[i] + p[j] + p[k]) / 3, (p[i + 2] + p[j + 2] + p[k + 2]) / 3, step);
        }
    }
    const R = n.length,
      P: Piece = {
        o,
        src: new (was.constructor as any)(was.length),
        ix: null as any,
        a: new Uint32Array(R),
        n: new Uint32Array(R),
        s: new Float32Array(R * N),
        f: new Uint8Array(R).fill(3),
        near: new Uint8Array(R),
        ghost: (o.material as THREE.Material).name === 'ghost',
        main: [0, was.length],
        dark: [0, was.length],
      },
      box = new Float32Array(R * 6),
      at = new Uint32Array(R);
    for (let i = 0, k = 0; i < R; i++) {
      P.a[i] = at[i] = k;
      k += P.n[i] = n[i] * 3;
      box.fill(1e9, i * 6, i * 6 + 3).fill(-1e9, i * 6 + 3, i * 6 + 6);
    }
    for (let t = 0; t < T; t++) {
      const r = run[t],
        b = r * 6;
      for (let c = 0; c < 3; c++) {
        const i = was[t * 3 + c];
        P.src[at[r]++] = i;
        for (let q = 0; q < 3; q++) {
          const v = p[i * 3 + q];
          if (v < box[b + q]) box[b + q] = v;
          if (v > box[b + q + 3]) box[b + q + 3] = v;
        }
      }
    }
    for (const [k, i] of ids) {
      const b = i * 6,
        w = box[b + 3] - box[b],
        h = box[b + 4] - box[b + 1],
        d = box[b + 5] - box[b + 2];
      P.s.set([(box[b] + box[b + 3]) / 2, (box[b + 1] + box[b + 4]) / 2, (box[b + 2] + box[b + 5]) / 2, Math.hypot(w, d) / 2, Math.hypot(w, h, d) / 2, STEPS[k & 7]], i * N); // prettier-ignore
    }
    /* whoever reads the list before the first picture finds all of it */
    P.ix = new THREE.BufferAttribute(P.src.slice(), 1);
    P.ix.setUsage(THREE.DynamicDrawUsage);
    g.setIndex(P.ix);
    if (P.ghost) o.userData.ghost = true;
    /* one list, two turns */
    const range = g.drawRange,
      own = this.all.get(o)?.own ?? o.onBeforeRender,
      seen = own === THREE.Object3D.prototype.onBeforeRender ? null : own;
    P.own = own;
    o.onBeforeRender = seen
      ? (...a) => {
          range.start = P.main[0];
          range.count = P.main[1];
          seen.apply(o, a);
        }
      : () => {
          range.start = P.main[0];
          range.count = P.main[1];
        };
    o.onBeforeShadow = () => {
      range.start = P.dark[0];
      range.count = P.dark[1];
    };
    this.all.set(o, P);
    this.was.fill(1e9);
  }
  /** what does this camera see? Asked before every picture; most of the time the answer is still the last one */
  look(cam: THREE.PerspectiveCamera) {
    const v = this.now,
      u = this.was,
      e = cam.matrixWorld.elements,
      p = cam.projectionMatrix.elements,
      ours = !!cam.isPerspectiveCamera,
      { sun, torch, key } = E.pool;
    v[0] = e[12];
    v[1] = e[13];
    v[2] = e[14];
    v[3] = Math.atan2(-e[8], -e[10]);
    v[4] = 0;
    if (ours) {
      /* on the map only, so that a puddle sees what the street sees: the widest of the four corners. Straight up or down in the picture: all round */
      for (let i = 0; i < 4; i++) {
        const x = ((i & 1 ? 1 : -1) + p[8]) / p[0],
          y = ((i & 2 ? 1 : -1) + p[9]) / p[5],
          a = Math.abs(Math.atan2(e[0] * x + e[4] * y - e[8], e[2] * x + e[6] * y - e[10]) - v[3]);
        v[4] = Math.max(v[4], a > PI ? TAU - a : a);
      }
      const z = Math.abs(e[9]);
      if (Math.abs(Math.sign(e[9]) * e[1] * p[0] + z * p[8]) < z && Math.abs(Math.sign(e[9]) * e[5] * p[5] + z * p[9]) < z) v[4] = PI;
    } else v[4] = 9;
    v[5] = sun.intensity > 0 ? 1 : 0;
    v[6] = sun.target.position.x;
    v[7] = sun.target.position.y;
    v[8] = sun.target.position.z;
    v[9] = sun.shadow.camera.right;
    v[10] = torch.position.x;
    v[11] = torch.position.z;
    v[12] = key.position.x;
    v[13] = key.position.z;
    const turned = Math.abs(v[3] - u[3]);
    if (
      Math.abs(v[0] - u[0]) + Math.abs(v[2] - u[2]) < STEP &&
      Math.abs(Math.abs(v[1]) - Math.abs(u[1])) < 6 &&
      Math.min(turned, TAU - turned) + Math.max(0, v[4] - u[4]) + Math.max(0, u[4] - v[4] - 0.3) < TURN &&
      v[5] === u[5] &&
      v[9] === u[9] &&
      Math.abs(v[6] - u[6]) + Math.abs(v[7] - u[7]) + Math.abs(v[8] - u[8]) < STEP &&
      Math.abs(v[10] - u[10]) + Math.abs(v[11] - u[11]) < STEP &&
      Math.abs(v[12] - u[12]) + Math.abs(v[13] - u[13]) < STEP
    )
      return;
    u.set(v);
    this.sort(!ours);
  }
  private sort(every: boolean) {
    const v = this.now,
      [x, y, z, yaw, half] = v,
      fx = Math.sin(yaw),
      fz = Math.cos(yaw),
      wide = Math.min(PI, half + TURN * 1.3),
      c = Math.cos(wide),
      s = Math.sin(wide),
      slack = STEP * 1.2,
      { sun, torch, key } = E.pool,
      lit = v[5] > 0,
      B = v[9] + slack,
      t = sun.target.position,
      d = sun.position.clone().sub(t).normalize(),
      l = Math.hypot(d.x, d.z) || 1,
      rx = d.z / l,
      rz = -d.x / l,
      /* the light's own upright: across the light and across its right hand */
      ux = d.y * rz,
      uy = d.z * rx - d.x * rz,
      uz = -d.y * rx,
      T = torch.position,
      Q = key.position,
      tr = torch.distance + slack,
      qr = key.distance + slack;
    for (const P of this.all.values()) {
      const q = P.s,
        cast = P.o.castShadow;
      let ch = false;
      for (let i = 0, o = 0; i < P.a.length; i++, o += N) {
        const X = q[o],
          Y = q[o + 1],
          Z = q[o + 2],
          r = q[o + 3] + slack,
          R = q[o + 4],
          dx = X - x,
          dz = Z - z,
          h = Math.sqrt(dx * dx + dz * dz),
          dy = Math.max(0, Math.min(Math.abs(Y - y), Math.abs(Y + y)) - 3),
          far = Math.sqrt(h * h + dy * dy) - R;
        let k = 0;
        if (every) k = 3;
        else if (far < q[o + 5]) {
          if (h < r || Math.abs(dx * fz - dz * fx) * c - (dx * fx + dz * fz) * s < r) k = 1;
          if (cast) {
            const ax = X - t.x,
              ay = Y - t.y,
              az = Z - t.z;
            if (lit && Math.abs(ax * rx + az * rz) < B + R && Math.abs(ax * ux + ay * uy + az * uz) < B + R) k |= 2;
            else if (Math.hypot(X - T.x, Z - T.z) < tr + R || Math.hypot(X - Q.x, Z - Q.z) < qr + R) k |= 2;
          }
        }
        if (P.ghost) k &= 2;
        else if (!cast) k &= 1;
        P.near[i] = far < 12 ? 0 : far < 35 ? 1 : far < 80 ? 2 : 3;
        if (k !== P.f[i]) {
          P.f[i] = k;
          ch = true;
        }
      }
      if (ch) this.write(P);
    }
  }
  private at = new Uint32Array(9);
  /** first what only throws a shadow, then what does both, then what is only seen; the near ones first, they hide the others */
  private write(P: Piece) {
    const at = this.at.fill(0),
      R = P.a.length,
      to = P.ix.array as Uint32Array,
      slot = (i: number) => (P.f[i] === 2 ? 0 : (P.f[i] === 3 ? 1 : 5) + P.near[i]);
    for (let i = 0; i < R; i++) if (P.f[i]) at[slot(i)] += P.n[i];
    const dark = at[0],
      both = at[1] + at[2] + at[3] + at[4];
    let sum = 0;
    for (let k = 0; k < 9; k++) {
      const n = at[k];
      at[k] = sum;
      sum += n;
    }
    for (let i = 0; i < R; i++)
      if (P.f[i]) {
        const k = slot(i);
        to.set(P.src.subarray(P.a[i], P.a[i] + P.n[i]), at[k]);
        at[k] += P.n[i];
      }
    /* fewer than none: three.js then makes no call at all */
    P.main[0] = dark;
    P.main[1] = sum - dark || -1;
    P.dark[1] = dark + both || -1;
    P.o.visible = sum > 0;
    P.o.geometry.setDrawRange(P.main[0], P.main[1]);
    if (!sum) return;
    P.ix.clearUpdateRanges();
    P.ix.addUpdateRange(0, sum);
    P.ix.needsUpdate = true;
  }
  /** for the tests: triangles in view, in shadow, and there are */
  get count() {
    let main = 0,
      dark = 0,
      of = 0;
    for (const P of this.all.values()) {
      main += Math.max(0, P.main[1]) / 3;
      dark += P.o.castShadow ? Math.max(0, P.dark[1]) / 3 : 0;
      of += P.src.length / 3;
    }
    return { main, dark, of, pieces: this.all.size };
  }
}
