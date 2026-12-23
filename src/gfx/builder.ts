import * as THREE from 'three';
import type { Phys, Col } from '../core/phys';
import { TAU } from '../core/util';
type G = { mat: THREE.Material; p: number[]; n: number[]; u: number[]; c: number[]; i: number[]; tile: number; cast: boolean; recv: boolean };
type BO = { r?: number; solid?: boolean | Partial<Col>; uv?: number; top?: boolean; bottom?: boolean; rot?: boolean };
const P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
/** Immediate-mode modeller. Everything pushed in the same material (and map chunk) becomes one draw call. */
export class Builder {
  M = new THREE.Matrix4();
  st: THREE.Matrix4[] = [];
  gs = new Map<string, G>();
  g!: G;
  tint = new THREE.Color(1, 1, 1);
  chunk = 0;
  phys: Phys | null = null;
  cast = true;
  recv = true;
  private mt!: THREE.Material;
  constructor(phys: Phys | null = null, chunk = 0) {
    this.phys = phys;
    this.chunk = chunk;
  }
  use(m: THREE.Material, tint?: any) {
    this.mt = m;
    if (tint !== undefined) this.tint.set(tint);
    else this.tint.setRGB(1, 1, 1);
    this.sel(0, 0, 0);
    return this;
  }
  col(c: any) {
    this.tint.set(c);
    return this;
  }
  private sel(x: number, y: number, z: number) {
    let k = this.mt.uuid + (this.cast ? 'c' : '') + (this.recv ? 'r' : '');
    if (this.chunk) {
      const e = this.M.elements,
        wx = e[0] * x + e[4] * y + e[8] * z + e[12],
        wz = e[2] * x + e[6] * y + e[10] * z + e[14];
      k += Math.floor(wx / this.chunk) + '_' + Math.floor(wz / this.chunk);
    }
    let g = this.gs.get(k);
    if (!g)
      this.gs.set(k, (g = { mat: this.mt, p: [], n: [], u: [], c: [], i: [], tile: (this.mt as any).tile || 1, cast: this.cast, recv: this.recv }));
    this.g = g;
  }
  push() {
    this.st.push(this.M.clone());
    return this;
  }
  pop() {
    this.M.copy(this.st.pop()!);
    return this;
  }
  t(x: number, y = 0, z = 0) {
    this.M.multiply(new THREE.Matrix4().makeTranslation(x, y, z));
    return this;
  }
  ry(a: number) {
    this.M.multiply(new THREE.Matrix4().makeRotationY(a));
    return this;
  }
  rx(a: number) {
    this.M.multiply(new THREE.Matrix4().makeRotationX(a));
    return this;
  }
  rz(a: number) {
    this.M.multiply(new THREE.Matrix4().makeRotationZ(a));
    return this;
  }
  s(x: number, y = x, z = x) {
    this.M.multiply(new THREE.Matrix4().makeScale(x, y, z));
    return this;
  }
  at(x: number, y: number, z: number, yaw: number, f: () => void) {
    this.push().t(x, y, z).ry(yaw);
    f();
    this.pop();
    return this;
  }
  world(x: number, y: number, z: number) {
    return new THREE.Vector3(x, y, z).applyMatrix4(this.M);
  }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, k = 1) {
    const e = this.M.elements,
      g = this.g;
    g.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
    let a = e[0] * nx + e[4] * ny + e[8] * nz,
      b = e[1] * nx + e[5] * ny + e[9] * nz,
      c = e[2] * nx + e[6] * ny + e[10] * nz;
    const l = Math.hypot(a, b, c) || 1;
    g.n.push(a / l, b / l, c / l);
    g.u.push(u, v);
    g.c.push(this.tint.r * k, this.tint.g * k, this.tint.b * k);
    return g.p.length / 3 - 1;
  }
  tri(a: number, b: number, c: number) {
    this.g.i.push(a, b, c);
  }
  solid(x: number, y: number, z: number, w: number, h: number, d: number, o: Partial<Col> = {}) {
    if (!this.phys) return;
    const p = this.world(x, y, z),
      e = this.M.elements;
    const sx = Math.hypot(e[0], e[2]) || 1,
      sz = Math.hypot(e[8], e[10]) || 1,
      sy = Math.abs(e[5]) || 1;
    return this.phys.box(p.x, p.z, w * sx, d * sz, p.y, p.y + h * sy, Math.atan2(-e[2], e[0]), o);
  }
  /** axis-aligned box: centred in x/z, bottom at y. `r` rounds the edges so they catch light. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, o: BO = {}) {
    const cy = y + h / 2;
    this.sel(x, cy, z);
    const t = (o.uv || 1) / this.g.tile,
      a = w / 2,
      b = h / 2,
      c = d / 2,
      r = Math.min(o.r || 0, a, b, c) * 0.999;
    const A = a - r,
      B = b - r,
      Cc = c - r,
      f: number[][] = [];
    const face = (nx: number, ny: number, nz: number, q: number[][]) => {
      const ix: number[] = [];
      for (const [px, py, pz, u, v] of q) ix.push(this.v(x + px, cy + py, z + pz, nx, ny, nz, u * t, v * t));
      this.tri(ix[0], ix[1], ix[2]);
      this.tri(ix[0], ix[2], ix[3]);
      f.push(ix);
    };
    /* the grain of a board runs along the board, whichever way it is turned */
    const grain = (this.mt as any).grain && o.rot === undefined;
    let R = grain ? h > w : o.rot;
    const uv = (u: number, v: number) => (R ? [v, u] : [u, v]);
    face(0, 0, 1, [
      [-A, -B, c, ...uv(-A, y)],
      [A, -B, c, ...uv(A, y)],
      [A, B, c, ...uv(A, y + h)],
      [-A, B, c, ...uv(-A, y + h)],
    ]);
    face(0, 0, -1, [
      [A, -B, -c, ...uv(-A, y)],
      [-A, -B, -c, ...uv(A, y)],
      [-A, B, -c, ...uv(A, y + h)],
      [A, B, -c, ...uv(-A, y + h)],
    ]);
    if (grain) R = h > d;
    face(1, 0, 0, [
      [a, -B, Cc, ...uv(-Cc, y)],
      [a, -B, -Cc, ...uv(Cc, y)],
      [a, B, -Cc, ...uv(Cc, y + h)],
      [a, B, Cc, ...uv(-Cc, y + h)],
    ]);
    face(-1, 0, 0, [
      [-a, -B, -Cc, ...uv(-Cc, y)],
      [-a, -B, Cc, ...uv(Cc, y)],
      [-a, B, Cc, ...uv(Cc, y + h)],
      [-a, B, -Cc, ...uv(-Cc, y + h)],
    ]);
    R = grain && d > w;
    face(0, 1, 0, [
      [-A, b, Cc, ...uv(x - A, z - Cc)],
      [A, b, Cc, ...uv(x + A, z - Cc)],
      [A, b, -Cc, ...uv(x + A, z + Cc)],
      [-A, b, -Cc, ...uv(x - A, z + Cc)],
    ]);
    face(0, -1, 0, [
      [-A, -b, -Cc, 0, 0],
      [A, -b, -Cc, w, 0],
      [A, -b, Cc, w, d],
      [-A, -b, Cc, 0, d],
    ]);
    if (r > 0) {
      const [F, K, X, N, T, D] = f;
      const q = (a1: number, b1: number, c1: number, d1: number) => {
        this.tri(a1, b1, c1);
        this.tri(a1, c1, d1);
      };
      q(F[1], X[0], X[3], F[2]);
      q(X[1], K[0], K[3], X[2]);
      q(K[1], N[0], N[3], K[2]);
      q(N[1], F[0], F[3], N[2]);
      q(F[3], F[2], T[1], T[0]);
      q(X[3], X[2], T[2], T[1]);
      q(K[3], K[2], T[3], T[2]);
      q(N[3], N[2], T[0], T[3]);
      q(D[3], D[2], F[1], F[0]);
      q(D[2], D[1], X[1], X[0]);
      q(D[1], D[0], K[1], K[0]);
      q(D[0], D[3], N[1], N[0]);
      this.tri(F[2], X[3], T[1]);
      this.tri(X[2], K[3], T[2]);
      this.tri(K[2], N[3], T[3]);
      this.tri(N[2], F[3], T[0]);
      this.tri(F[1], D[2], X[0]);
      this.tri(X[1], D[1], K[0]);
      this.tri(K[1], D[0], N[0]);
      this.tri(N[1], D[3], F[0]);
    }
    if (o.solid) this.solid(x, y, z, w, h, d, o.solid === true ? {} : o.solid);
    return this;
  }
  cyl(
    x: number,
    y: number,
    z: number,
    r0: number,
    r1: number,
    h: number,
    seg = 14,
    o: { cap?: boolean; solid?: boolean | Partial<Col>; uv?: number; arc?: number; flat?: boolean } = {},
  ) {
    this.sel(x, y, z);
    const t = (o.uv || 1) / this.g.tile,
      arc = o.arc || TAU,
      sl = (r0 - r1) / (h || 1);
    let base = -1;
    if (h > 0)
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * arc,
          c = Math.sin(a),
          s = Math.cos(a),
          k = Math.max(1, Math.round(arc * Math.max(r0, r1) * t || 1));
        const j = this.v(x + c * r0, y, z + s * r0, c, sl, s, (i / seg) * k, y * t);
        this.v(x + c * r1, y + h, z + s * r1, c, sl, s, (i / seg) * k, (y + h) * t);
        if (i) {
          this.tri(j - 2, j, j + 1);
          this.tri(j - 2, j + 1, j - 1);
        }
        if (base < 0) base = j;
      }
    if (o.cap !== false)
      for (const [r, yy, n] of [
        [r1, y + h, 1],
        [r0, y, -1],
      ]) {
        if (r <= 0 || (n < 0 && h > 0 && y < 0.001)) continue;
        const m = this.v(x, yy, z, 0, n, 0, x * t, z * t);
        let p = -1;
        for (let i = 0; i <= seg; i++) {
          const a = (i / seg) * arc,
            j = this.v(x + Math.sin(a) * r, yy, z + Math.cos(a) * r, 0, n, 0, (x + Math.sin(a) * r) * t, (z + Math.cos(a) * r) * t);
          if (p >= 0) n > 0 ? this.tri(m, p, j) : this.tri(m, j, p);
          p = j;
        }
      }
    if (o.solid && this.phys) {
      const p = this.world(x, y, z),
        e = this.M.elements,
        sc = Math.hypot(e[0], e[2]);
      this.phys.cyl(p.x, p.z, Math.max(r0, r1) * sc, p.y, p.y + h, o.solid === true ? {} : o.solid);
    }
    return this;
  }
  /** smooth parametric surface; u wraps if closed */
  surf(
    nu: number,
    nv: number,
    f: (u: number, v: number) => number[],
    o: { flip?: boolean; us?: number; vs?: number; closed?: boolean; shade?: (u: number, v: number) => number } = {},
  ) {
    const a = f(0, 0);
    this.sel(a[0], a[1], a[2]);
    const pts: number[][] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pts.push(f(i / nu, j / nv));
    const W = nu + 1,
      nr = pts.map(() => [0, 0, 0]);
    const add = (i: number, n: number[]) => {
      nr[i][0] += n[0];
      nr[i][1] += n[1];
      nr[i][2] += n[2];
    };
    const tr: number[][] = [];
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const q = j * W + i;
        for (const [A, B, Cc] of o.flip
          ? [
              [q, q + W + 1, q + 1],
              [q, q + W, q + W + 1],
            ]
          : [
              [q, q + 1, q + W + 1],
              [q, q + W + 1, q + W],
            ]) {
          const p = pts[A],
            r = pts[B],
            s = pts[Cc],
            x1 = r[0] - p[0],
            y1 = r[1] - p[1],
            z1 = r[2] - p[2],
            x2 = s[0] - p[0],
            y2 = s[1] - p[1],
            z2 = s[2] - p[2],
            n = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2];
          add(A, n);
          add(B, n);
          add(Cc, n);
          tr.push([A, B, Cc]);
        }
      }
    if (o.closed)
      for (let j = 0; j <= nv; j++) {
        const p = j * W,
          q = p + nu;
        for (let k = 0; k < 3; k++) nr[p][k] = nr[q][k] = nr[p][k] + nr[q][k];
      }
    const us = o.us ?? 1,
      vs = o.vs ?? 1;
    let b = 0;
    pts.forEach((p, i) => {
      const n = nr[i],
        u = (i % W) / nu,
        v = Math.floor(i / W) / nv,
        j = this.v(p[0], p[1], p[2], n[0], n[1], n[2], u * us, v * vs, o.shade ? o.shade(u, v) : 1);
      if (!i) b = j;
    });
    for (const q of tr) this.tri(b + q[0], b + q[1], b + q[2]);
    return this;
  }
  /** surface of revolution: profile [[r,y],...] bottom to top */
  lathe(x: number, y: number, z: number, pr: number[][], seg = 18) {
    const n = pr.length - 1;
    return this.surf(
      seg,
      n,
      (u, v) => {
        const p = pr[Math.round(v * n)],
          a = u * TAU;
        return [x + Math.sin(a) * p[0], y + p[1], z + Math.cos(a) * p[0]];
      },
      { closed: true, us: 2 },
    );
  }
  sphere(x: number, y: number, z: number, rx: number, ry = rx, rz = rx, su = 14, sv = 10) {
    return this.surf(
      su,
      sv,
      (u, v) => {
        const a = u * TAU,
          b = (v - 0.5) * Math.PI,
          c = Math.cos(b);
        return [x + Math.sin(a) * c * rx, y + Math.sin(b) * ry, z + Math.cos(a) * c * rz];
      },
      { closed: true, us: 2 },
    );
  }
  /** round tube through points */
  tube(pts: number[][], r: number | ((t: number) => number), seg = 6, cap = true) {
    this.sel(pts[0][0], pts[0][1], pts[0][2]);
    const n = pts.length,
      R = typeof r === 'number' ? () => r : r,
      T = P[0],
      N = P[1],
      B = P[2],
      D = P[3];
    let len = 0;
    const t = 1 / this.g.tile;
    N.set(0, 0, 0);
    let pr = -1;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(n - 1, i + 1)];
      T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (!i) {
        D.set(Math.abs(T.y) < 0.9 ? 0 : 1, Math.abs(T.y) < 0.9 ? 1 : 0, 0);
        N.crossVectors(T, D).normalize();
      } else {
        N.addScaledVector(T, -N.dot(T)).normalize();
        len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
      }
      B.crossVectors(T, N);
      const rr = R(i / (n - 1));
      let first = -1;
      for (let k = 0; k <= seg; k++) {
        const q = (k / seg) * TAU,
          c = Math.cos(q),
          s = Math.sin(q),
          nx = N.x * c + B.x * s,
          ny = N.y * c + B.y * s,
          nz = N.z * c + B.z * s,
          j = this.v(pts[i][0] + nx * rr, pts[i][1] + ny * rr, pts[i][2] + nz * rr, nx, ny, nz, k / seg, len * t);
        if (first < 0) first = j;
      }
      if (pr >= 0)
        for (let k = 0; k < seg; k++) {
          this.tri(pr + k, pr + k + 1, first + k + 1);
          this.tri(pr + k, first + k + 1, first + k);
        }
      if (cap && (i === 0 || i === n - 1) && rr > 0.004) {
        const s = i ? 1 : -1,
          m = this.v(pts[i][0], pts[i][1], pts[i][2], T.x * s, T.y * s, T.z * s, 0, 0);
        for (let k = 0; k < seg; k++) s > 0 ? this.tri(m, first + k, first + k + 1) : this.tri(m, first + k + 1, first + k);
      }
      pr = first;
    }
    return this;
  }
  bar(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: number, seg = 6) {
    return this.tube(
      [
        [x0, y0, z0],
        [x1, y1, z1],
      ],
      r,
      seg,
    );
  }
  /** flat quad a,b,c,d counter-clockwise from the front */
  quad(a: number[], b: number[], c: number[], d: number[], uv?: number[]) {
    this.sel(a[0], a[1], a[2]);
    const A = P[0].set(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      B = P[1].set(d[0] - a[0], d[1] - a[1], d[2] - a[2]),
      n = P[2].crossVectors(A, B).normalize();
    const t = 1 / this.g.tile,
      w = A.length() * t,
      h = B.length() * t;
    const u = uv || [0, 0, w, 0, w, h, 0, h];
    const i = this.v(a[0], a[1], a[2], n.x, n.y, n.z, u[0], u[1]);
    this.v(b[0], b[1], b[2], n.x, n.y, n.z, u[2], u[3]);
    this.v(c[0], c[1], c[2], n.x, n.y, n.z, u[4], u[5]);
    this.v(d[0], d[1], d[2], n.x, n.y, n.z, u[6], u[7]);
    this.tri(i, i + 1, i + 2);
    this.tri(i, i + 2, i + 3);
    return this;
  }
  /** upright picture plane facing +z, centred at x,y with 0..1 uvs */
  pic(x: number, y: number, z: number, w: number, h: number, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
    return this.quad(
      [x - w / 2, y - h / 2, z],
      [x + w / 2, y - h / 2, z],
      [x + w / 2, y + h / 2, z],
      [x - w / 2, y + h / 2, z],
      [u0, v0, u1, v0, u1, v1, u0, v1],
    );
  }
  /** convex-ish polygon [[x,y],...] CCW, extruded from z0 to z1 */
  prism(pts: number[][], z0: number, z1: number, o: { uv?: number } = {}) {
    this.sel(pts[0][0], pts[0][1], z0);
    const t = (o.uv || 1) / this.g.tile,
      n = pts.length;
    const sh = THREE.ShapeUtils.triangulateShape(
      pts.map((p) => new THREE.Vector2(p[0], p[1])),
      [],
    );
    for (const [z, s] of [
      [z1, 1],
      [z0, -1],
    ]) {
      let b = -1;
      for (const p of pts) {
        const j = this.v(p[0], p[1], z, 0, 0, s, p[0] * t, p[1] * t);
        if (b < 0) b = j;
      }
      for (const q of sh) s > 0 ? this.tri(b + q[0], b + q[1], b + q[2]) : this.tri(b + q[0], b + q[2], b + q[1]);
    }
    let l = 0;
    for (let i = 0; i < n; i++) {
      const p = pts[i],
        q = pts[(i + 1) % n],
        dx = q[0] - p[0],
        dy = q[1] - p[1],
        d = Math.hypot(dx, dy);
      if (d < 1e-6) continue;
      const nx = dy / d,
        ny = -dx / d;
      const a = this.v(p[0], p[1], z0, nx, ny, 0, z0 * t, l * t);
      this.v(q[0], q[1], z0, nx, ny, 0, z0 * t, (l + d) * t);
      this.v(q[0], q[1], z1, nx, ny, 0, z1 * t, (l + d) * t);
      this.v(p[0], p[1], z1, nx, ny, 0, z1 * t, l * t);
      this.tri(a, a + 1, a + 2);
      this.tri(a, a + 2, a + 3);
      l += d;
    }
    return this;
  }
  tris() {
    let n = 0;
    for (const g of this.gs.values()) n += g.i.length / 3;
    return n;
  }
  geo(g: G) {
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3));
    b.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3));
    b.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2));
    b.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3));
    b.setIndex(g.i);
    return b;
  }
  build(parent?: THREE.Object3D) {
    const o = new THREE.Group();
    for (const g of this.gs.values()) {
      if (!g.i.length) continue;
      const m = new THREE.Mesh(this.geo(g), g.mat);
      /* something that glows throws no shadow */
      m.castShadow = g.cast && !(g.mat as any).isMeshBasicMaterial;
      m.receiveShadow = g.recv;
      m.matrixAutoUpdate = false;
      o.add(m);
    }
    this.gs.clear();
    if (parent) parent.add(o);
    return o;
  }
  /** single merged geometry, ignoring materials — for instancing */
  merged() {
    const gs = [...this.gs.values()].filter((g) => g.i.length);
    const out: G = { ...gs[0], p: [], n: [], u: [], c: [], i: [] };
    for (const g of gs) {
      const b = out.p.length / 3;
      for (const v of g.p) out.p.push(v);
      for (const v of g.n) out.n.push(v);
      for (const v of g.u) out.u.push(v);
      for (const v of g.c) out.c.push(v);
      for (const v of g.i) out.i.push(v + b);
    }
    this.gs.clear();
    return this.geo(out);
  }
}
