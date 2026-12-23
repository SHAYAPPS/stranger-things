import { Vector3 } from 'three';
import { clamp } from './util';
/** Static world: oriented boxes, cylinders and ramps in a hash grid. Enough physics for a story game, and it never explodes. */
export interface Col {
  k: 0 | 1 | 2;
  x: number;
  z: number;
  hw: number;
  hd: number;
  c: number;
  s: number;
  y0: number;
  y1: number;
  ya?: number;
  yb?: number;
  off?: boolean;
  nocam?: boolean;
  tag?: string;
  q?: number;
  soft?: boolean;
}
const CELL = 4,
  KEY = (i: number, j: number) => (i + 5000) * 10000 + (j + 5000);
export class Phys {
  cols: Col[] = [];
  grid = new Map<number, Col[]>();
  height: (x: number, z: number) => number = () => 0;
  q = 0;
  dyn: Col[] = [];
  bounds: [number, number, number, number] | null = null; // hard limits minx,minz,maxx,maxz
  add(c: Col) {
    const e = Math.abs(c.hw * c.c) + Math.abs(c.hd * c.s),
      f = Math.abs(c.hw * c.s) + Math.abs(c.hd * c.c);
    for (let i = Math.floor((c.x - e) / CELL); i <= Math.floor((c.x + e) / CELL); i++)
      for (let j = Math.floor((c.z - f) / CELL); j <= Math.floor((c.z + f) / CELL); j++) {
        const k = KEY(i, j);
        let a = this.grid.get(k);
        if (!a) this.grid.set(k, (a = []));
        a.push(c);
      }
    this.cols.push(c);
    return c;
  }
  box(x: number, z: number, w: number, d: number, y0: number, y1: number, yaw = 0, o: Partial<Col> = {}) {
    return this.add({ k: 0, x, z, hw: w / 2, hd: d / 2, c: Math.cos(yaw), s: Math.sin(yaw), y0, y1, ...o });
  }
  cyl(x: number, z: number, r: number, y0: number, y1: number, o: Partial<Col> = {}) {
    return this.add({ k: 1, x, z, hw: r, hd: r, c: 1, s: 0, y0, y1, ...o });
  }
  /** walkable slope: local -z edge at ya, +z edge at yb */
  ramp(x: number, z: number, w: number, d: number, ya: number, yb: number, yaw = 0) {
    return this.add({ k: 2, x, z, hw: w / 2, hd: d / 2, c: Math.cos(yaw), s: Math.sin(yaw), y0: Math.min(ya, yb), y1: Math.max(ya, yb), ya, yb });
  }
  private each(x: number, z: number, r: number, f: (c: Col) => void) {
    const q = ++this.q;
    const i0 = Math.floor((x - r) / CELL),
      i1 = Math.floor((x + r) / CELL),
      j0 = Math.floor((z - r) / CELL),
      j1 = Math.floor((z + r) / CELL);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const a = this.grid.get(KEY(i, j));
        if (a)
          for (const c of a)
            if (c.q !== q && !c.off) {
              c.q = q;
              f(c);
            }
      }
    for (const c of this.dyn) if (!c.off) f(c);
  }
  /** roads lie on the land and are higher in the middle. Feet, wheels and rain go by what `X.strip` really laid down */
  private roads = new Map<number, number[][]>();
  road(ax: number, az: number, bx: number, bz: number, w: number, y: number, crown: number) {
    const L = Math.hypot(bx - ax, bz - az);
    if (L < 1e-3) return;
    const r = [ax, az, (bx - ax) / L, (bz - az) / L, L, w / 2, y, crown],
      m = w / 2;
    for (let i = Math.floor((Math.min(ax, bx) - m) / CELL); i <= Math.floor((Math.max(ax, bx) + m) / CELL); i++)
      for (let j = Math.floor((Math.min(az, bz) - m) / CELL); j <= Math.floor((Math.max(az, bz) + m) / CELL); j++) {
        const k = KEY(i, j),
          a = this.roads.get(k);
        if (a) a.push(r);
        else this.roads.set(k, [r]);
      }
  }
  private lift(x: number, z: number) {
    const a = this.roads.get(KEY(Math.floor(x / CELL), Math.floor(z / CELL)));
    let m = 0;
    if (a)
      for (const [ax, az, ux, uz, L, hw, y, cr] of a) {
        const dx = x - ax,
          dz = z - az,
          s = dx * ux + dz * uz,
          u = (dz * ux - dx * uz) / hw;
        if (s > -0.05 && s < L + 0.05 && u > -1 && u < 1) m = Math.max(m, y + cr * (1 - u * u));
      }
    return m;
  }
  ground(x: number, z: number, y: number, step = 0.45) {
    let g = this.height(x, z) + this.lift(x, z);
    this.each(x, z, 0.05, (c) => {
      if (c.k === 1) {
        const dx = x - c.x,
          dz = z - c.z;
        if (dx * dx + dz * dz < c.hw * c.hw && c.y1 <= y + step && c.y1 > g) g = c.y1;
        return;
      }
      const dx = x - c.x,
        dz = z - c.z,
        lx = dx * c.c - dz * c.s,
        lz = dx * c.s + dz * c.c;
      if (Math.abs(lx) > c.hw || Math.abs(lz) > c.hd) return;
      const t = c.k === 2 ? c.ya! + (c.yb! - c.ya!) * clamp((lz + c.hd) / (2 * c.hd)) : c.y1;
      if (t <= y + step && t > g) g = t;
    });
    return g;
  }
  /** push a vertical capsule out of everything solid. returns true if it touched something. `low`: how wide it is where only something low stands in the way, a chair or a crate */
  resolve(p: Vector3, r0: number, h: number, step = 0.42, low = r0) {
    let hit = false;
    for (let it = 0; it < 3; it++) {
      let any = false;
      this.each(p.x, p.z, r0 + 0.05, (c) => {
        if (c.k === 2 || c.y1 <= p.y + step || c.y0 >= p.y + h) return;
        const dx = p.x - c.x,
          dz = p.z - c.z,
          r = c.y1 < p.y + 1.25 ? low : r0;
        if (c.k === 1) {
          const R = c.hw + r,
            d = Math.hypot(dx, dz);
          if (d < R) {
            const k = d > 1e-4 ? (R - d) / d : 0;
            p.x += dx * k || R;
            p.z += dz * k;
            any = true;
          }
          return;
        }
        const lx = dx * c.c - dz * c.s,
          lz = dx * c.s + dz * c.c,
          qx = clamp(lx, -c.hw, c.hw),
          qz = clamp(lz, -c.hd, c.hd);
        let ox = lx - qx,
          oz = lz - qz,
          d = Math.hypot(ox, oz);
        if (d >= r) return;
        if (d < 1e-5) {
          const px = c.hw - Math.abs(lx),
            pz = c.hd - Math.abs(lz);
          if (px < pz) {
            ox = (lx < 0 ? -1 : 1) * (px + r);
            oz = 0;
          } else {
            ox = 0;
            oz = (lz < 0 ? -1 : 1) * (pz + r);
          }
        } else {
          const k = (r - d) / d;
          ox *= k;
          oz *= k;
        }
        p.x += ox * c.c + oz * c.s;
        p.z += -ox * c.s + oz * c.c;
        any = true;
      });
      if (!any) break;
      hit = true;
    }
    if (this.bounds) {
      const b = this.bounds;
      const x = clamp(p.x, b[0], b[2]),
        z = clamp(p.z, b[1], b[3]);
      if (x !== p.x || z !== p.z) hit = true;
      p.x = x;
      p.z = z;
    }
    return hit;
  }
  /** first hit distance along a ray, or max */
  ray(o: Vector3, d: Vector3, max: number, cam = false) {
    let best = max;
    const mx = o.x + d.x * max * 0.5,
      mz = o.z + d.z * max * 0.5,
      r = Math.hypot(d.x, d.z) * max * 0.5 + 0.1;
    this.each(mx, mz, r, (c) => {
      /* a camera looks past posts and table legs instead of jumping at you */
      if (c.k === 2 || (cam && (c.nocam || (c.k === 1 && c.hw < 0.16)))) return;
      const dx = o.x - c.x,
        dz = o.z - c.z;
      let t0 = 0,
        t1 = best;
      if (Math.abs(d.y) < 1e-6) {
        if (o.y < c.y0 || o.y > c.y1) return;
      } else {
        let a = (c.y0 - o.y) / d.y,
          b = (c.y1 - o.y) / d.y;
        if (a > b) [a, b] = [b, a];
        t0 = Math.max(t0, a);
        t1 = Math.min(t1, b);
        if (t0 > t1) return;
      }
      if (c.k === 1) {
        const A = d.x * d.x + d.z * d.z,
          B = dx * d.x + dz * d.z,
          C = dx * dx + dz * dz - c.hw * c.hw;
        if (A < 1e-8) return;
        const D = B * B - A * C;
        if (D < 0) return;
        const s = Math.sqrt(D),
          a = (-B - s) / A,
          b = (-B + s) / A;
        t0 = Math.max(t0, a);
        t1 = Math.min(t1, b);
        if (t0 <= t1 && t0 < best) best = t0;
        return;
      }
      const ox = dx * c.c - dz * c.s,
        oz = dx * c.s + dz * c.c,
        ex = d.x * c.c - d.z * c.s,
        ez = d.x * c.s + d.z * c.c;
      for (const [p, v, h] of [
        [ox, ex, c.hw],
        [oz, ez, c.hd],
      ] as const) {
        if (Math.abs(v) < 1e-7) {
          if (Math.abs(p) > h) return;
        } else {
          let a = (-h - p) / v,
            b = (h - p) / v;
          if (a > b) [a, b] = [b, a];
          t0 = Math.max(t0, a);
          t1 = Math.min(t1, b);
          if (t0 > t1) return;
        }
      }
      if (t0 < best) best = t0;
    });
    return best;
  }
  sees(a: Vector3, b: Vector3) {
    const d = new Vector3().subVectors(b, a),
      l = d.length();
    if (l < 0.01) return true;
    d.divideScalar(l);
    return this.ray(a, d, l) >= l - 0.05;
  }
  /** does a wall stand between two points at chest height? Only what is taller than a person and is passed right through: neither furniture nor the wall a thing hangs on */
  wall(a: Vector3, b: Vector3) {
    return Math.hypot(b.x - a.x, b.z - a.z) >= 0.2 && this.through(a, b, (c) => c.y0 <= a.y - 0.6 && c.y1 >= a.y + 0.7);
  }
  /** does the line from a to b go in on one side of such a box and out on the other? */
  private through(a: { x: number; z: number }, b: { x: number; z: number }, such: (c: Col) => boolean) {
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    if (l < 1e-4) return false;
    const dx = (b.x - a.x) / l,
      dz = (b.z - a.z) / l;
    let hit = false;
    this.each((a.x + b.x) / 2, (a.z + b.z) / 2, l / 2 + 0.1, (c) => {
      if (hit || c.k !== 0 || !such(c)) return;
      const ox = a.x - c.x,
        oz = a.z - c.z,
        p = [ox * c.c - oz * c.s, ox * c.s + oz * c.c],
        v = [dx * c.c - dz * c.s, dx * c.s + dz * c.c],
        h = [c.hw, c.hd];
      let t0 = 0,
        t1 = 1e9;
      for (let i = 0; i < 2; i++) {
        if (Math.abs(v[i]) < 1e-7) {
          if (Math.abs(p[i]) > h[i]) return;
          continue;
        }
        const m = (-h[i] - p[i]) / v[i],
          n = (h[i] - p[i]) / v[i];
        t0 = Math.max(t0, Math.min(m, n));
        t1 = Math.min(t1, Math.max(m, n));
      }
      /* a line that ends inside has reached the thing itself */
      if (t0 > 0 && t1 > t0 && t1 < l - 0.03) hit = true;
    });
    return hit;
  }
  /** A* over a half-metre grid; understands stairs. Used by NPCs, the creature, and the automated playtester. */
  path(a: Vector3, b: Vector3, r = 0.3, lim = 60000): Vector3[] | null {
    const G = 0.5,
      S = (v: number) => Math.round(v / G),
      L = (y: number) => Math.round(y / 2.4) + 8;
    const id = (i: number, j: number, y: number) => ((i + 2048) * 4096 + (j + 2048)) * 32 + L(y);
    const p = new Vector3();
    const free = new Map<number, number>();
    /* standing here somebody touches something */
    const close = new Set<number>();
    let touch = false;
    const stand = (i: number, j: number, y: number) => {
      const x = i * G,
        z = j * G;
      const g = this.ground(x, z, y);
      if (g < y - 1.2) return NaN;
      p.set(x, g, z);
      this.resolve(p, r, 1.2);
      const off = Math.hypot(p.x - x, p.z - z);
      touch = off > 1e-3;
      if (off > 0.13) return NaN;
      return g;
    };
    const ti = S(b.x),
      tj = S(b.z);
    const open: [number, number, number, number, number][] = [];
    const came = new Map<number, number>(),
      cost = new Map<number, number>(),
      pos = new Map<number, [number, number, number]>();
    const push = (f: number, i: number, j: number, y: number, k: number) => {
      open.push([f, i, j, y, k]);
      let n = open.length - 1;
      while (n) {
        const q = (n - 1) >> 1;
        if (open[q][0] <= open[n][0]) break;
        [open[q], open[n]] = [open[n], open[q]];
        n = q;
      }
    };
    const pop = () => {
      const t = open[0],
        l = open.pop()!;
      if (open.length) {
        open[0] = l;
        let n = 0;
        for (;;) {
          let m = n,
            x = 2 * n + 1;
          if (x < open.length && open[x][0] < open[m][0]) m = x;
          if (x + 1 < open.length && open[x + 1][0] < open[m][0]) m = x + 1;
          if (m === n) break;
          [open[m], open[n]] = [open[n], open[m]];
          n = m;
        }
      }
      return t;
    };
    const si = S(a.x),
      sj = S(a.z);
    const sk = id(si, sj, a.y);
    cost.set(sk, 0);
    pos.set(sk, [a.x, a.y, a.z]);
    push(0, si, sj, a.y, sk);
    let bk = sk,
      bd = 1e9,
      n = 0;
    while (open.length && n++ < lim) {
      const [, i, j, y, k] = pop();
      const d = Math.hypot(i - ti, j - tj) + Math.abs(y - b.y) * 0.5;
      if (d < bd) {
        bd = d;
        bk = k;
        if (d < 1.01) break;
      }
      const g = cost.get(k)!;
      for (let di = -1; di <= 1; di++)
        for (let dj = -1; dj <= 1; dj++) {
          if (!di && !dj) continue;
          const ni = i + di,
            nj = j + dj;
          const hk = ((ni + 2048) * 4096 + (nj + 2048)) * 256 + (Math.round(y / 0.3) & 255);
          let ny = free.get(hk);
          if (ny === undefined) {
            ny = stand(ni, nj, y);
            free.set(hk, ny);
            if (touch) close.add(hk);
          }
          if (ny !== ny) continue;
          /* a thin rail between two places that are both free, one on each side of it */
          if (close.has(hk)) {
            const u = pos.get(k)!,
              lo = Math.max(y, ny);
            if (this.through({ x: u[0], z: u[2] }, { x: ni * G, z: nj * G }, (c) => c.y0 < lo + 1.2 && c.y1 > lo + 0.45)) continue;
          }
          if (di && dj) {
            const A = stand(i + di, j, y),
              B = stand(i, j + dj, y);
            if (A !== A || B !== B) continue;
          }
          const nk = id(ni, nj, ny),
            c = g + (di && dj ? 1.414 : 1) + Math.abs(ny - y) * 0.5;
          if (c < (cost.get(nk) ?? 1e9)) {
            cost.set(nk, c);
            came.set(nk, k);
            pos.set(nk, [ni * G, ny, nj * G]);
            push(c + Math.hypot(ni - ti, nj - tj), ni, nj, ny, nk);
          }
        }
    }
    if (bd > 3.2) return null;
    const out: Vector3[] = [];
    let c: number | undefined = bk;
    while (c !== undefined) {
      const q = pos.get(c)!;
      out.push(new Vector3(q[0], q[1], q[2]));
      c = came.get(c);
    }
    out.reverse();
    // string-pull
    const res = [out[0]];
    let i = 0;
    const clear = (u: Vector3, v: Vector3) => {
      const l = Math.hypot(v.x - u.x, v.z - u.z),
        m = Math.ceil(l / 0.3);
      let y = u.y;
      for (let q = 1; q <= m; q++) {
        const x = u.x + ((v.x - u.x) * q) / m,
          z = u.z + ((v.z - u.z) * q) / m;
        const g = this.ground(x, z, y);
        if (Math.abs(g - y) > 0.45) return false;
        y = g;
        p.set(x, y, z);
        this.resolve(p, r * 0.95, 1.2);
        if (Math.hypot(p.x - x, p.z - z) > 0.04) return false;
      }
      return Math.abs(y - v.y) < 0.7;
    };
    while (i < out.length - 1) {
      let j = Math.min(out.length - 1, i + 24);
      while (j > i + 1 && !clear(out[i], out[j])) j--;
      res.push(out[j]);
      i = j;
    }
    return res;
  }
}
