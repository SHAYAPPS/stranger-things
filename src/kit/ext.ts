import * as THREE from 'three';
import type { Builder } from '../gfx/builder';
import { Builder as B2 } from '../gfx/builder';
import { mat, glow } from '../gfx/materials';
import { board, curtainTex, cut, fit, F, age, neonCut, stick, windowCut } from './signs';
import { glowsOf, shared } from './glows';
import type { Day } from './current';
import { SHOWS, type Stage } from './displays';
import { lath, shade, small } from './shade';
import { clamp, fbm, lerp, noise2, PI, rng, smooth, TAU } from '../core/util';
import type { World, LightDef } from '../core/world';
export const WARM = '#ffb45e',
  AMBER = '#ffae5a';
const M = {
  wood: () => mat('wood', { rough: 0.8 }),
  white: () => mat(null, { rough: 0.62, key: 'wpaint' }),
  iron: () => mat('metal', { rough: 0.7 }),
  chrome: () => mat(null, { rough: 0.18, metal: 0.95 }),
};
/** heightfield ground in chunks. tint gives per-vertex colour, m picks the material per cell */
export function terrain(
  w: World,
  a: number[],
  step: number,
  m: (x: number, z: number) => THREE.Material,
  tint: (x: number, z: number) => THREE.Color,
  y0 = 0,
) {
  const b = w.b;
  const h = w.phys.height;
  for (let z = a[1]; z < a[3]; z += step)
    for (let x = a[0]; x < a[2]; x += step) {
      const cx = x + step / 2,
        cz = z + step / 2;
      b.use(m(cx, cz));
      const g = b.g,
        t = 1 / g.tile,
        ix: number[] = [];
      for (const [X, Z] of [
        [x, z],
        [x, z + step],
        [x + step, z + step],
        [x + step, z],
      ]) {
        const y = h(X, Z) + y0,
          e = 0.4,
          nx = h(X - e, Z) - h(X + e, Z),
          nz = h(X, Z - e) - h(X, Z + e);
        b.tint.copy(tint(X, Z));
        ix.push(b.v(X, y, Z, nx, 2 * e, nz, X * t, Z * t));
      }
      b.tri(ix[0], ix[1], ix[2]);
      b.tri(ix[0], ix[2], ix[3]);
    }
}
export interface Layer {
  m: THREE.Material;
  /** above zero = this layer lies here. The edge follows zero, so give something that changes evenly: a distance, or soft noise. The last layer has none and takes the rest */
  f?: (x: number, z: number) => number;
  /** paint the corner; `f` is the value there, so that a layer can thin out towards its edge */
  tint?: (x: number, z: number, c: THREE.Color, f: number) => void;
}
/** ground in layers, first come first served, with borders that run where they like instead of along a grid */
export function soil(w: World, a: number[], step: number, L: Layer[], y0 = 0) {
  const b = w.b,
    cast = b.cast,
    h = w.phys.height,
    nx = Math.round((a[2] - a[0]) / step),
    nz = Math.round((a[3] - a[1]) / step),
    n = L.length,
    e = 0.4,
    c = new THREE.Color(),
    grid: number[][] = [];
  /* a corner: place, normal, then what each layer thinks of it, then each layer's color */
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = a[0] + i * step,
        z = a[1] + j * step,
        q = [x, h(x, z) + y0, z, h(x - e, z) - h(x + e, z), 2 * e, h(x, z - e) - h(x, z + e)];
      for (const l of L) q.push(l.f ? l.f(x, z) : 1);
      L.forEach((l, k) => {
        c.setRGB(1, 1, 1);
        l.tint?.(x, z, c, q[6 + k]);
        q.push(c.r, c.g, c.b);
      });
      grid.push(q);
    }
  const put = (k: number, p: number[][]) => {
    if (p.length < 3) return;
    b.use(L[k].m);
    const t = 1 / b.g.tile,
      o = 6 + n + k * 3,
      ix = p.map((q) => {
        b.tint.setRGB(q[o], q[o + 1], q[o + 2]);
        return b.v(q[0], q[1], q[2], q[3], q[4], q[5], q[0] * t, q[2] * t);
      });
    for (let i = 1; i + 1 < ix.length; i++) b.tri(ix[0], ix[i], ix[i + 1]);
  };
  /* the part of a shape where layer k is above zero, and the part where it is not */
  const cut2 = (p: number[][], k: number) => {
    const A: number[][] = [],
      B: number[][] = [],
      f = 6 + k;
    p.forEach((q, i) => {
      const r = p[(i + 1) % p.length];
      (q[f] > 0 ? A : B).push(q);
      if (q[f] > 0 !== r[f] > 0) {
        const t = q[f] / (q[f] - r[f]),
          m = q.map((v, d) => v + (r[d] - v) * t);
        A.push(m);
        B.push(m);
      }
    });
    return [A, B];
  };
  /* the ground takes shadows and throws none */
  b.cast = false;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const s = j * (nx + 1) + i,
        q = [grid[s], grid[s + nx + 1], grid[s + nx + 2], grid[s + 1]];
      let k = 0;
      while (k < n - 1 && q.every((p) => p[6 + k] <= 0)) k++;
      if (q.every((p) => p[6 + k] > 0)) put(k, q);
      else
        for (const t of [
          [q[0], q[1], q[2]],
          [q[0], q[2], q[3]],
        ]) {
          let rest = t;
          for (let l = k; l < n && rest.length > 2; l++) {
            const [A, B] = cut2(rest, l);
            put(l, A);
            rest = B;
          }
        }
    }
  b.cast = cast;
}
/** strip along a polyline, draped on the terrain */
export function strip(
  w: World,
  pts: number[][],
  wd: number,
  o: { m?: THREE.Material; col?: any; y?: number; step?: number; crown?: number; off?: number; edge?: number } = {},
) {
  const b = w.b,
    cast = b.cast,
    S = o.step ?? 2,
    y0 = o.y ?? 0.03;
  b.cast = false;
  const P: number[][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i],
      [bx, bz] = pts[i + 1],
      L = Math.hypot(bx - ax, bz - az),
      n = Math.max(1, Math.round(L / S));
    for (let k = 0; k < n; k++) P.push([lerp(ax, bx, k / n), lerp(az, bz, k / n)]);
  }
  P.push(pts[pts.length - 1]);
  let len = 0;
  const nx = 4;
  const rows: number[][] = [];
  b.use(o.m || mat('asphalt', { bump: 0.45 }));
  for (let i = 0; i < P.length; i++) {
    const p = P[Math.max(0, i - 1)],
      q = P[Math.min(P.length - 1, i + 1)],
      dx = q[0] - p[0],
      dz = q[1] - p[1],
      L = Math.hypot(dx, dz) || 1,
      ox = -dz / L,
      oz = dx / L;
    if (i) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    if (i % 12 === 0 && i) {
      b.use(o.m || mat('asphalt', { bump: 0.45 }));
    }
    rows.push([P[i][0], P[i][1], ox, oz, len]);
  }
  const T = 1 / ((o.m || mat('asphalt', { bump: 0.45 })) as any).tile;
  for (let i = 0; i < rows.length - 1; i++) {
    const mx = (rows[i][0] + rows[i + 1][0]) / 2,
      mz = (rows[i][1] + rows[i + 1][1]) / 2;
    (b as any).sel(mx, 0, mz);
    const ix: number[] = [];
    for (const r of [rows[i], rows[i + 1]])
      for (let k = 0; k <= nx; k++) {
        const u = (k / nx - 0.5) * wd + (o.off || 0),
          x = r[0] + r[2] * u,
          z = r[1] + r[3] * u,
          cr = (o.crown ?? 0.05) * (1 - Math.pow((2 * k) / nx - 1, 2));
        b.tint.set(o.col || '#ffffff').multiplyScalar(k === 0 || k === nx ? (o.edge ?? 0.8) : 1);
        ix.push(b.v(x, w.phys.height(x, z) + y0 + cr, z, 0, 1, 0, u * T, r[4] * T));
      }
    for (let k = 0; k < nx; k++) {
      const a = ix[k],
        c = ix[k + 1],
        d = ix[k + nx + 1],
        e = ix[k + nx + 2];
      b.tri(a, c, e);
      b.tri(a, e, d);
    }
  }
  b.cast = cast;
  return P;
}
export function dashes(w: World, pts: number[][], o: { w?: number; len?: number; gap?: number; col?: string; off?: number; y?: number } = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i],
      [bx, bz] = pts[i + 1],
      L = Math.hypot(bx - ax, bz - az),
      n = Math.floor(L / ((o.len ?? 2.2) + (o.gap ?? 3))),
      ux = (bx - ax) / L,
      uz = (bz - az) / L;
    for (let k = 0; k < n; k++) {
      const s = (k + 0.5) * (L / n) - (o.len ?? 2.2) / 2;
      strip(
        w,
        [
          [ax + ux * s, az + uz * s],
          [ax + ux * (s + (o.len ?? 2.2)), az + uz * (s + (o.len ?? 2.2))],
        ],
        o.w ?? 0.12,
        {
          m: mat(null, { rough: 0.8, decal: true, key: 'line' }),
          col: o.col || '#b89a3c',
          y: (o.y ?? 0.03) + 0.052,
          crown: 0,
          off: o.off,
          edge: 1,
          step: 1.4,
        },
      );
    }
  }
}
/** gooseneck lamp with an enamel shade. Deliberately the same silhouette as something else. */
export function streetLamp(
  w: World,
  x: number,
  z: number,
  yaw: number,
  o: { on?: boolean; tag?: string; h?: number; i?: number; y?: number; moths?: boolean; fl?: LightDef['fl']; dead?: boolean; col?: string } = {},
): LightDef {
  const b = w.b,
    G = glowsOf(w),
    y = o.y ?? w.phys.height(x, z),
    h = o.h ?? 4.05;
  b.push().t(x, y, z).ry(yaw);
  b.use(M.iron(), '#2b3532');
  b.cyl(0, 0, 0, 0.1, 0.075, 0.5, 8);
  b.cyl(0, 0.5, 0, 0.055, 0.045, h - 0.75, 8, { cap: false });
  b.cyl(0, 0.48, 0, 0.085, 0.085, 0.05, 8);
  const p: number[][] = [];
  for (let i = 0; i <= 8; i++) {
    const a = PI - (i / 8) * PI * 0.94;
    p.push([0, h - 0.28 + Math.sin(a) * 0.34, 0.36 + Math.cos(a) * 0.36]);
  }
  b.tube(p, 0.032, 6, false);
  b.col('#2c3b38');
  const shade = [
    [0.235, -0.02],
    [0.225, 0],
    [0.15, 0.075],
    [0.075, 0.125],
    [0.05, 0.17],
    [0.001, 0.18],
  ];
  b.lathe(0, h - 0.42, 0.71, shade, 14);
  b.solid(0, 0, 0, 0.24, 4, 0.24, { nocam: true });
  const bp = b.world(0, h - 0.46, 0.71),
    l = w.light(0, 0, 0, o.col || AMBER, o.i ?? 78, 17, { tag: o.tag || 'street', moths: o.moths !== false, fl: o.fl });
  l.p.set(bp.x, bp.y - 0.25, bp.z);
  l.on = o.on !== false && !o.dead;
  G.bulbs.set(l, bp);
  /* the inside of the shade: white enamel, bright when the lamp is on */
  G.panel(
    l,
    b,
    o.col || '#ffc98a',
    1.5,
    (q) =>
      q.surf(
        10,
        3,
        (u, v) => {
          const k = shade[Math.round(v * 3)],
            a = u * TAU;
          return [Math.sin(a) * k[0] * 0.97, h - 0.422 + k[1], 0.71 + Math.cos(a) * k[0] * 0.97];
        },
        { closed: true, flip: true },
      ),
    { off: 0.09 },
  );
  G.panel(l, b, o.col || '#ffbf70', 8, (q) => q.sphere(0, h - 0.46, 0.71, 0.075, 0.09, 0.075, 7, 5), { off: 0.03 });
  G.halo(l, bp, 2.1, o.col || '#ffae5c', 0.85);
  G.cone(l, bp, 0.2, 1.9, h - 0.4, o.col || '#ffb868', 0.15);
  G.pool(l, [0, w.phys.ground(bp.x, bp.z, y + 0.4) + 0.03 - y, 0.71], 7.5, o.col || '#ffac55', 0.24);
  b.pop();
  return l;
}
export function pole(w: World, x: number, z: number, yaw = 0, h = 8.5) {
  const b = w.b,
    y = w.phys.height(x, z);
  b.push().t(x, y, z).ry(yaw);
  b.use(M.wood(), '#6a5a4a');
  b.cyl(0, 0, 0, 0.15, 0.11, h, 9);
  b.box(0, h - 0.75, 0, 2.3, 0.12, 0.1);
  b.box(0, h - 1.5, 0, 1.6, 0.1, 0.09);
  b.use(mat(null, { rough: 0.25 }), '#5a7a74');
  const t: THREE.Vector3[] = [];
  for (const u of [-1, -0.45, 0.45, 1]) {
    b.cyl(u, h - 0.63, 0, 0.035, 0.03, 0.11, 7);
    t.push(b.world(u, h - 0.54, 0));
  }
  b.use(M.iron(), '#7a807c');
  b.cyl(0.32, h - 2.6, 0, 0.2, 0.2, 0.75, 12);
  b.solid(0, 0, 0, 0.3, h, 0.3, { nocam: true });
  b.pop();
  return t;
}
export function wires(w: World, a: THREE.Vector3[], c: THREE.Vector3[], sag = 0.7) {
  const b = w.b;
  b.use(mat(null, { rough: 0.8, key: 'wire' }), '#0c0d0e');
  const cs = b.cast;
  b.cast = false;
  for (let i = 0; i < Math.min(a.length, c.length); i++) {
    const p: number[][] = [];
    for (let k = 0; k <= 9; k++) {
      const t = k / 9;
      p.push([lerp(a[i].x, c[i].x, t), lerp(a[i].y, c[i].y, t) - sag * 4 * t * (1 - t), lerp(a[i].z, c[i].z, t)]);
    }
    b.tube(p, 0.012, 3, false);
  }
  b.cast = cs;
}
export interface WindowO {
  /** lit from inside: true, or the color of the curtains */
  lit?: boolean | string;
  trim?: string;
  cur?: string;
  /** gives it a light of its own with this tag, that can be switched */
  tag?: string;
  shut?: string;
  i?: number;
  dark?: string;
  /** what can be seen in it: 'lamp' | 'cat' | 'plant' | 'tv' | 'bats' | 'stairs' | 'kitchen' | 'plain' */
  pic?: string;
  /** starts dark, but can be switched on */
  off?: boolean;
  /** the light it goes on and off with, if it has none of its own */
  by?: LightDef | null;
}
/** a window on a wall facing +z at (x,y,z): frame, sash, sill, dark glass, and a lit room behind it. Gives back its light */
export function window_(b: Builder, w: World | null, x: number, y: number, z: number, W: number, H: number, o: WindowO = {}): LightDef | null {
  /* a frame is two centimeters deep: nobody misses its shadow */
  const cast = b.cast;
  b.cast = false;
  b.use(M.white(), o.trim || '#e8e0cc');
  const f = 0.075;
  lath(b, x, y + H, z, W + 0.24, 0.11, 0.09, 'flrtb');
  lath(b, x, y - 0.07, z + 0.03, W + 0.26, 0.07, 0.15);
  for (const s of [1, -1]) lath(b, x + s * (W / 2 + f / 2), y, z, f, H, 0.07, 'flr');
  lath(b, x, y + H / 2 - 0.025, z - 0.005, W, 0.05, 0.05, 'ftb');
  lath(b, x, y, z - 0.012, 0.028, H, 0.035, 'flr');
  let l = o.by || null;
  const own = shared(w, b);
  if (!o.lit || own) {
    b.use(mat(null, { rough: 0.05, metal: 0.4, env: 1.6, key: 'glassdark' }), o.dark || '#10171b');
    b.pic(x, y + H / 2, z - 0.02, W, H);
  }
  if (o.lit) {
    const cur = typeof o.lit === 'string' ? o.lit : o.cur || '#b0793a',
      tv = o.pic === 'tv';
    if (own) {
      if (o.tag) {
        l = w!.light(x, y + H / 2, z + 0.7, tv ? '#9ab8ff' : WARM, 6, 5, { tag: o.tag, pri: 0.7, fl: tv ? 'tv' : undefined });
        l.on = !o.off;
      }
      glowsOf(w!).panel(l, b, '#ffffff', o.i ?? 1.5, (q) => q.pic(x, y + H / 2, z - 0.016, W, H), { cut: windowCut(o.pic || 'plain', cur) });
    } else {
      const m = glow('#ffffff', o.i ?? 1.5, { map: curtainTex(cur) });
      if (w && o.tag) {
        const q = new B2();
        q.M.copy(b.M);
        q.use(m);
        q.pic(x, y + H / 2, z - 0.02, W, H);
        const g = q.build(w.scene);
        l = w.light(x, y + H / 2, z + 0.7, WARM, 6, 5, { mesh: g.children[0] as THREE.Mesh, tag: o.tag, pri: 0.7 });
        l.on = !o.off;
      } else {
        b.use(m);
        b.pic(x, y + H / 2, z - 0.02, W, H);
      }
    }
  }
  if (o.shut) {
    b.use(M.white(), o.shut);
    for (const s of [1, -1]) {
      const c = x + s * (W / 2 + 0.32),
        p = (H - 0.08) / 7;
      lath(b, c, y - 0.03, z, 0.36, H + 0.08, 0.04);
      /* slats: each one leans out, and has a dark edge under it */
      for (let i = 0; i < 7; i++) {
        const y0 = y + 0.05 + i * p,
          y1 = y0 + p * 0.94;
        b.quad([c - 0.14, y0, z + 0.036], [c + 0.14, y0, z + 0.036], [c + 0.14, y1, z + 0.0205], [c - 0.14, y1, z + 0.0205]);
        b.quad([c - 0.14, y0, z + 0.0205], [c + 0.14, y0, z + 0.0205], [c + 0.14, y0, z + 0.036], [c - 0.14, y0, z + 0.036]);
      }
    }
  }
  b.cast = cast;
  return l;
}
export function door_(
  b: Builder,
  x: number,
  y: number,
  z: number,
  col: string,
  o: {
    trim?: string;
    glass?: boolean;
    lit?: boolean;
    w?: number;
    h?: number;
    /** the light its pane goes on and off with, and the level it is in */
    by?: [World, LightDef | null];
  } = {},
) {
  const W = o.w ?? 0.95,
    H = o.h ?? 2.08,
    cast = b.cast;
  b.cast = false;
  b.use(M.white(), o.trim || '#e8e0cc');
  lath(b, x, y + H, z, W + 0.26, 0.13, 0.1, 'flrtb');
  for (const s of [1, -1]) lath(b, x + s * (W / 2 + 0.06), y, z, 0.12, H, 0.09, 'flr');
  b.use(mat('wood', { rough: 0.55, bump: 0.5 }), col);
  b.box(x, y, z - 0.02, W, H, 0.07);
  b.col(new THREE.Color(col).multiplyScalar(0.72));
  for (const [px, py, pw, ph] of [
    [-0.21, 0.18, 0.3, 0.6],
    [0.21, 0.18, 0.3, 0.6],
    ...(o.glass
      ? []
      : [
          [-0.21, 0.95, 0.3, 0.9],
          [0.21, 0.95, 0.3, 0.9],
        ]),
  ])
    lath(b, x + px * W, y + py, z + 0.012, pw * W * 1.1, ph, 0.012);
  if (o.glass) {
    const by = o.by && shared(o.by[0], b) ? o.by : null;
    if (!o.lit || by) {
      b.use(mat(null, { rough: 0.05, metal: 0.4, env: 1.6, key: 'glassdark' }), '#131a1e');
      b.pic(x, y + 1.42, z + 0.022, W * 0.66, 0.85);
    }
    if (o.lit && by) glowsOf(by[0]).panel(by[1], b, '#ffc878', 1.3, (q) => q.pic(x, y + 1.42, z + 0.026, W * 0.66, 0.85));
    else if (o.lit) b.use(glow('#ffc878', 1.3)).pic(x, y + 1.42, z + 0.022, W * 0.66, 0.85);
  }
  b.use(M.chrome(), '#c9a85a');
  b.sphere(x + W * 0.4, y + 1.0, z + 0.06, 0.035, 0.035, 0.035, 6, 4);
  b.cast = cast;
}
export interface HouseO {
  w?: number;
  d?: number;
  fl?: 1 | 2;
  col?: string;
  trim?: string;
  roof?: string;
  axis?: 'x' | 'z';
  porch?: 'full' | 'half' | 'stoop';
  door?: string;
  lit?: number;
  seed?: number;
  chim?: boolean;
  num?: string;
  tag?: string;
  porchOn?: boolean;
  shut?: string;
  ruin?: boolean;
  pumpkin?: boolean;
  open?: boolean;
  swing?: boolean;
  porchTag?: string;
  bare?: boolean;
  /** its windows can be lit, but start dark */
  asleep?: boolean;
  /** windows of one room share its lamp: five rooms on a floor */
  rooms?: boolean;
}
/** a whole house facing +z (front). returns the porch light and useful points */
export function house(w: World, x: number, z: number, yaw: number, o: HouseO = {}) {
  const b = w.b,
    r = rng((o.seed ?? 1) * 313 + 17),
    W = o.w ?? 9,
    D = o.d ?? 8,
    fl = o.fl ?? 2,
    fh = 2.75,
    base = 0.55,
    H = base + fh * fl,
    col = o.col || '#c9c2ad',
    trim = o.trim || '#efe8d6',
    y = w.phys.height(x, z);
  const sid = mat('siding');
  b.push().t(x, y, z).ry(yaw);
  b.use(mat('stone', { rough: 0.95 }), '#a8a498');
  b.box(0, -1, 0, W - 0.06, base + 1, D - 0.06);
  b.use(sid, col);
  b.box(0, base, 0, W, H - base, D);
  b.solid(0, -1, 0, W, H + 4, D);
  b.use(M.white(), trim);
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * (W / 2 - 0.02), base, sz * (D / 2 - 0.02), 0.14, H - base, 0.14);
  b.box(0, base - 0.08, 0, W + 0.08, 0.14, D + 0.08);
  if (fl === 2) b.box(0, base + fh - 0.06, 0, W + 0.03, 0.1, D + 0.03);
  // roof
  const ax = o.axis || (r() < 0.5 ? 'x' : 'z'),
    span = ax === 'x' ? D : W,
    len = ax === 'x' ? W : D,
    pitch = r.r(0.62, 0.82),
    rise = (span / 2) * pitch,
    ov = 0.45,
    sl = Math.hypot(span / 2 + ov, (span / 2 + ov) * pitch),
    an = Math.atan(pitch),
    rc = o.roof || r.pick(['#4a4540', '#5a4238', '#3c4448', '#4c4a3c']);
  b.push().t(0, H, 0);
  if (ax === 'x') b.ry(PI / 2);
  b.use(sid, col);
  b.prism(
    [
      [-span / 2, 0],
      [span / 2, 0],
      [0, rise],
    ],
    -len / 2,
    len / 2,
  );
  b.use(mat('shingle'), rc);
  for (const s of [1, -1]) {
    b.push()
      .t(s * (span / 4 + ov / 2), rise / 2 - (ov * pitch) / 2 + 0.06, 0)
      .rz(-s * an);
    b.push().ry(PI / 2);
    b.box(0, -0.05, 0, len + ov * 1.4, 0.1, sl, {});
    b.pop();
    b.pop();
  }
  b.box(0, rise + 0.03, 0, 0.26, 0.1, len + ov * 1.4);
  b.use(M.white(), trim);
  for (const e of [1, -1])
    for (const s of [1, -1]) {
      b.push()
        .t(s * (span / 4 + ov / 2), rise / 2 - (ov * pitch) / 2 - 0.03, e * (len / 2 + ov * 0.7))
        .rz(-s * an);
      b.box(0, -0.09, 0, sl, 0.17, 0.05);
      b.pop();
    }
  for (const s of [1, -1]) {
    b.use(M.white(), trim);
    b.box(s * (span / 2 + ov), -ov * pitch - 0.07, 0, 0.12, 0.12, len + ov * 1.4);
  }
  for (const e of [1, -1]) {
    b.push().t(0, 0, e * (len / 2));
    if (e < 0) b.ry(PI);
    if (rise > 1.6) window_(b, null, 0, rise * 0.22, 0.03, 0.75, 0.85, { trim, lit: r() < 0.12 && !o.ruin ? '#8a5a3a' : undefined });
    b.pop();
  }
  b.pop();
  let smoke: THREE.Vector3 | null = null;
  if (o.chim ?? r() < 0.7) {
    const cx = r.pick([-1, 1]) * W * 0.3;
    smoke = b.world(cx, H + rise + 1.5, -D * 0.12);
    b.use(mat('brick'));
    b.box(cx, H - 0.3, -D * 0.12, 0.75, rise + 1.3, 0.6);
    b.use(mat('concrete'), '#aaa');
    b.box(cx, H + rise + 1.0, -D * 0.12, 0.88, 0.09, 0.73);
    b.use(mat(null, { rough: 0.9 }), '#6a3a28');
    b.cyl(cx, H + rise + 1.09, -D * 0.12, 0.12, 0.1, 0.3, 10);
  }
  // windows all round
  const tag = o.tag,
    L = o.lit ?? 0.35,
    pr = rng((o.seed ?? 1) * 77 + 5),
    /* windows have luck of their own: pumpkins and porch swings must not come and go with the lights */
    wr = rng((o.seed ?? 1) * 131 + 9),
    PICS = ['plain', 'plain', 'lamp', 'lamp', 'cat', 'plant', 'stairs', 'kitchen', 'bats', 'tv'],
    wins: LightDef[] = [],
    rooms = new Map<string, LightDef>();
  const win = (px: number, py: number, pz: number, a: number, ww = 1.0, wh = 1.4) => {
    b.push().t(px, py, pz).ry(a);
    const lit = !o.ruin && wr() < L,
      room = `${py > base + fh ? 1 : 0}${pz > 0 ? 'f' : 'b'}${Math.sign(Math.round(px))}`,
      by = o.rooms ? rooms.get(room) : undefined,
      q = window_(b, w, 0, 0, 0.03, ww, wh, {
        trim,
        lit: lit ? wr.pick(['#b0793a', '#a8573a', '#8a7a4a', '#c79a5a']) : undefined,
        tag: lit && !by ? tag : undefined,
        by,
        pic: PICS[Math.floor(pr() * PICS.length)],
        off: o.asleep,
        shut: o.shut && a === 0 ? o.shut : undefined,
        dark: o.ruin ? '#050708' : undefined,
      });
    if (q && !by) {
      wins.push(q);
      rooms.set(room, q);
    }
    b.pop();
  };
  const doorX = o.porch === 'stoop' ? 0 : r.pick([-1, 1]) * W * 0.16;
  for (let f = 0; f < fl; f++) {
    const yy = base + fh * f + 0.85;
    const n = W > 8 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const px = lerp(-W / 2 + 1.35, W / 2 - 1.35, i / (n - 1));
      if (f === 0 && Math.abs(px - doorX) < 1.3) continue;
      win(px, yy, D / 2, 0);
    }
    for (const s of [1, -1]) for (const pz of [-D * 0.24, D * 0.24]) win(s * (W / 2), yy, pz, (s * PI) / 2, 0.9, 1.3);
    for (const px of [-W * 0.28, W * 0.28]) win(px, yy, -D / 2, PI, 0.95, 1.25);
  }
  // porch
  const pk = o.porch || 'full',
    pd = pk === 'stoop' ? 1.3 : 2.0,
    pw = pk === 'full' ? W : pk === 'half' ? W * 0.6 : 2.2,
    px = pk === 'full' ? 0 : pk === 'half' ? doorX : doorX,
    pz = D / 2 + pd / 2;
  if (!o.open)
    door_(b, doorX, base, D / 2 + 0.03, o.door || r.pick(['#7a2f24', '#2f4a4a', '#3c3a2c', '#4a2f3c']), {
      trim,
      glass: r() < 0.6,
      lit: !o.ruin && L > 0.3 && r() < 0.6,
      by: wins.length ? [w, wins[0]] : undefined,
    });
  b.use(mat('plank'), '#8f8676');
  b.box(px, base - 0.09, pz, pw, 0.09, pd);
  b.solid(px, -1, pz, pw, base + 1, pd);
  b.use(M.white(), trim);
  b.box(px, base - 0.3, D / 2 + pd - 0.03, pw, 0.22, 0.05);
  b.use(mat('plank'), '#4a453c');
  for (let i = 0; i < pw / 0.22; i++) b.pic(px - pw / 2 + 0.11 + i * 0.22, (base - 0.35) / 2, D / 2 + pd - 0.045, 0.06, base - 0.15);
  const st = 1.5;
  b.use(mat('plank'), '#8a8070');
  for (let i = 0; i < 3; i++) b.box(doorX, base - 0.09 - (i + 1) * 0.155, D / 2 + pd + 0.16 + i * 0.3, st, 0.055, 0.32);
  b.use(M.white(), trim);
  for (const s of [1, -1])
    b.quad(
      [doorX + s * st * 0.5, base - 0.1, D / 2 + pd],
      [doorX + s * st * 0.5, -0.1, D / 2 + pd + 0.02],
      [doorX + s * st * 0.5, -0.1, D / 2 + pd + 1.0],
      [doorX + s * st * 0.5, base - 0.46, D / 2 + pd + 0.95],
    );
  {
    const p = b.world(doorX, 0, D / 2 + pd + 0.48),
      e = b.M.elements;
    w.phys.ramp(p.x, p.z, st, 1.0, y + base, y, Math.atan2(-e[2], e[0]));
  }
  if (pk !== 'stoop') {
    b.use(M.white(), trim);
    const ph = 2.42,
      n = Math.max(2, Math.round(pw / 2.6));
    for (let i = 0; i <= n; i++) {
      const X = px - pw / 2 + 0.1 + (i * (pw - 0.2)) / n;
      b.box(X, base, D / 2 + pd - 0.12, 0.12, ph, 0.12);
      b.box(X, base + ph - 0.14, D / 2 + pd - 0.12, 0.2, 0.1, 0.2);
      if (i < n) {
        const X2 = X + (pw - 0.2) / n,
          mid = (X + X2) / 2;
        if (Math.abs(mid - doorX) > (pw / n) * 0.55) {
          b.box(mid, base + 0.78, D / 2 + pd - 0.12, X2 - X - 0.1, 0.06, 0.07);
          b.box(mid, base + 0.12, D / 2 + pd - 0.12, X2 - X - 0.1, 0.05, 0.05);
          const k = Math.round((X2 - X) / 0.17);
          for (let j = 1; j < k; j++) b.box(X + ((X2 - X) * j) / k, base + 0.15, D / 2 + pd - 0.12, 0.035, 0.65, 0.035);
          b.solid(mid, base, D / 2 + pd - 0.12, X2 - X, 0.9, 0.1, { nocam: true });
        }
      }
    }
    b.box(px, base + ph, pz, pw + 0.06, 0.16, pd + 0.06);
    b.use(mat('shingle'), rc);
    b.push()
      .t(px, base + ph + 0.36, pz + 0.05)
      .rx(0.2);
    b.box(0, -0.05, 0, pw + 0.5, 0.08, pd + 0.55);
    b.pop();
    b.use(mat('board'), '#d8d2c0');
    b.box(px, base + ph - 0.02, pz, pw - 0.1, 0.02, pd - 0.1);
  } else {
    b.use(M.white(), trim);
    b.box(px, base + 2.4, D / 2 + 0.5, 1.7, 0.12, 1.0);
    for (const s of [1, -1]) b.bar(px + s * 0.7, base + 2.4, D / 2 + 0.9, px + s * 0.7, base + 1.9, D / 2 + 0.05, 0.03);
  }
  // porch light
  const lx = doorX + 0.78,
    ly = base + 1.92,
    lz = D / 2 + 0.16;
  b.use(mat(null, { rough: 0.4, metal: 0.5 }), '#2a2622');
  b.box(lx, ly + 0.12, lz - 0.09, 0.1, 0.18, 0.04);
  b.bar(lx, ly + 0.22, lz - 0.08, lx, ly + 0.24, lz, 0.012);
  b.lathe(
    lx,
    ly + 0.14,
    lz,
    [
      [0.085, 0],
      [0.075, 0.03],
      [0.03, 0.09],
      [0.001, 0.1],
    ],
    12,
  );
  const bp = b.world(lx, ly + 0.09, lz);
  const G = glowsOf(w),
    l = w.light(0, 0, 0, WARM, 17, 10, { tag: o.porchTag || 'porch', moths: true });
  l.p.copy(b.world(lx, ly - 0.05, lz + 0.35));
  l.on = !!o.porchOn;
  G.bulbs.set(l, bp);
  G.panel(l, b, '#ffc478', 9, (q) => q.sphere(lx, ly + 0.09, lz, 0.042, 0.05, 0.042, 8, 6), { off: 0.03 });
  G.halo(l, bp, 1.3, '#ffb566', 0.8);
  G.pool(l, [lx - 0.4, base + 0.012, lz + 0.8], 2.6, '#ffb060', 0.22);
  if (o.num) {
    b.use(M.chrome(), '#b89a5a');
    const t = cut('num' + o.num, 128, 64, (g, a, h) => {
      g.fillStyle = '#23302e';
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#e8d8a8';
      fit(g, o.num!, a / 2, h / 2 + 3, a * 0.86, 46, F.ov, 800);
    });
    stick(b, t, doorX - 0.78, base + 1.75, D / 2 + 0.012, 0.3, 0.15);
  }
  if (o.pumpkin ?? (!o.ruin && r() < 0.6)) {
    for (const [k, q] of [
      [0.95, 0],
      [1.2, 1],
    ])
      pumpkin(b, doorX + (k as number) * (r() < 0.5 ? 1 : -1), base, D / 2 + pd - 0.35 - (q as number) * 0.2, r.r(0.13, 0.2));
  }
  if (o.swing || (pk === 'full' && r() < 0.35)) {
    const X = px - Math.sign(doorX || 1) * pw * 0.28;
    b.use(mat('plank'), '#c9bfa8');
    b.box(X, base + 0.45, pz - 0.2, 1.3, 0.05, 0.45);
    b.box(X, base + 0.55, pz - 0.42, 1.3, 0.45, 0.04);
    b.use(M.iron(), '#555');
    for (const s of [1, -1]) b.bar(X + s * 0.6, base + 0.5, pz - 0.2, X + s * 0.6, base + 2.4, pz - 0.2, 0.008, 4);
  }
  if (!o.ruin && r() < 0.6) {
    b.use(M.iron(), '#8a8f8c');
    const ax2 = W * 0.2;
    b.bar(ax2, H + rise * 0.6, 0, ax2, H + rise + 2, 0, 0.018);
    for (let i = 0; i < 5; i++) b.bar(ax2 - 0.5 + i * 0.05, H + rise + 1.5 + i * 0.1, 0, ax2 + 0.5 - i * 0.05, H + rise + 1.5 + i * 0.1, 0, 0.008, 4);
  }
  b.use(M.white(), trim);
  b.bar(W / 2 + 0.04, H - 0.4, D / 2 - 0.2, W / 2 + 0.04, 0.2, D / 2 - 0.2, 0.04, 6);
  const out = {
    light: l,
    /** the lights of its lit windows, one by one */
    wins,
    /** the top of its chimney */
    smoke,
    bulb: bp,
    door: b.world(doorX, base, D / 2 + 0.7),
    step: b.world(doorX, 0, D / 2 + pd + 1.6),
    front: b.world(doorX, 0, D / 2 + pd + 4),
    doorX,
    base,
    y,
  };
  b.pop();
  return out;
}
export function pumpkin(b: Builder, x: number, y: number, z: number, r: number) {
  b.use(mat(null, { rough: 0.45, key: 'pump' }), '#d9691c');
  b.surf(
    20,
    5,
    (u, v) => {
      const a = u * TAU,
        p = (v - 0.5) * PI,
        k = 1 - 0.09 * Math.pow(Math.abs(Math.sin(a * 5)), 0.6);
      return [
        x + Math.sin(a) * Math.cos(p) * r * k,
        y + r * 0.78 + Math.sin(p) * r * 0.78 * (1 - 0.12 * Math.cos(p)),
        z + Math.cos(a) * Math.cos(p) * r * k,
      ];
    },
    { closed: true },
  );
  b.use(M.wood(), '#6a6a3c');
  b.tube(
    [
      [x, y + r * 1.45, z],
      [x + 0.01, y + r * 1.7, z],
      [x + r * 0.2, y + r * 1.9, z],
    ],
    r * 0.11,
    6,
  );
}
export function mailbox(b: Builder, x: number, y: number, z: number, yaw: number, name = '', flag = false) {
  b.push().t(x, y, z).ry(yaw);
  b.use(M.wood(), '#8a7a66');
  b.box(0, 0, 0, 0.09, 1.02, 0.09);
  b.use(mat('metal', { rough: 0.6 }), '#9aa09c');
  b.box(0, 1.02, 0, 0.2, 0.12, 0.46, { r: 0.01 });
  b.push()
    .t(0, 1.14, -0.23)
    .rx(PI / 2);
  b.cyl(0, 0, 0, 0.1, 0.1, 0.46, 14);
  b.pop();
  b.use(mat(null, { rough: 0.5 }), '#c8402c');
  if (flag) b.box(0.115, 1.1, 0.1, 0.012, 0.24, 0.03);
  else b.box(0.115, 1.1, 0.02, 0.012, 0.03, 0.2);
  if (name) {
    const t = cut('mb' + name, 256, 64, (g, w, h) => {
      g.fillStyle = '#9aa09c';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#23302e';
      fit(g, name, w / 2, h / 2 + 2, w * 0.9, 44, F.mk);
    });
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.106, 1.1, 0)
        .ry((s * PI) / 2);
      stick(b, t, 0, 0, 0, 0.4, 0.1);
      b.pop();
    }
  }
  b.solid(0, 0, 0, 0.2, 1.2, 0.4, { nocam: true });
  b.pop();
}
export function picket(w: World, pts: number[][], o: { h?: number; col?: string; gap?: number[] } = {}) {
  const b = w.b,
    h = o.h ?? 0.95;
  b.use(M.white(), o.col || '#ddd6c4');
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i],
      [bx, bz] = pts[i + 1],
      L = Math.hypot(bx - ax, bz - az),
      yaw = Math.atan2(-(bz - az), bx - ax),
      n = Math.round(L / 0.15);
    b.push().t(ax, 0, az).ry(yaw);
    for (let k = 0; k <= n; k++) {
      const X = (k * L) / n,
        wx = ax + ((bx - ax) * k) / n,
        wz = az + ((bz - az) * k) / n,
        y = w.phys.height(wx, wz);
      const j = 0.02 * Math.sin(k * 7.7 + ax);
      b.box(X, y + 0.05, 0, 0.085, h + j, 0.022);
      if (k % 15 === 0) b.box(X, y - 0.1, -0.05, 0.1, h + 0.2, 0.1);
    }
    const m = w.phys.height((ax + bx) / 2, (az + bz) / 2);
    b.box(L / 2, m + 0.25, -0.025, L, 0.07, 0.03);
    b.box(L / 2, m + h * 0.76, -0.025, L, 0.07, 0.03);
    b.pop();
    w.phys.box((ax + bx) / 2, (az + bz) / 2, L, 0.16, m - 1, m + h, yaw, { nocam: true });
  }
}
export function boards(w: World, pts: number[][], h = 1.75, col = '#8a7c68') {
  const b = w.b,
    r = rng(pts.length * 9 + pts[0][0]);
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i],
      [bx, bz] = pts[i + 1],
      L = Math.hypot(bx - ax, bz - az),
      yaw = Math.atan2(-(bz - az), bx - ax),
      n = Math.round(L / 0.155),
      m = w.phys.height((ax + bx) / 2, (az + bz) / 2);
    b.push().t(ax, m, az).ry(yaw);
    shade(b, [[L / 2, -0.1, 0, L, h + 0.09, 0.012]], () => {
      b.use(mat('board'), col);
      for (let k = 0; k < n; k++) lath(b, (k + 0.5) * (L / n), 0, 0, 0.148, h + r.r(-0.03, 0.03), 0.022, 'fkt');
      for (let k = 0; k <= Math.round(L / 2.4); k++) b.box((k * L) / Math.max(1, Math.round(L / 2.4)), -0.2, -0.06, 0.1, h + 0.1, 0.1);
      b.box(L / 2, 0.3, -0.03, L, 0.08, 0.04);
      b.box(L / 2, h - 0.35, -0.03, L, 0.08, 0.04);
    });
    b.pop();
    w.phys.box((ax + bx) / 2, (az + bz) / 2, L, 0.16, m - 1, m + h, yaw);
  }
}
export interface ShopO {
  w?: number;
  d?: number;
  name: string;
  sub?: string;
  bg?: string;
  fg?: string;
  aw?: [string, string] | null;
  brick?: string;
  fl?: number;
  lit?: boolean;
  neon?: [string, string];
  /** what the window shows: a name from `SHOWS` in `kit/displays.ts` */
  show?: string;
  /** older fronts name their goods; a window of dry goods until they have one of their own */
  goods?: string;
  /** gold lettering on the glass, one line or two */
  glass?: string[];
  /** a hand-lettered card in the door */
  card?: string;
  /** has everything that shines, but starts with the lights off: they can be switched on one by one */
  asleep?: boolean;
  /** which day it is, for windows that change */
  day?: Day;
  seed?: number;
  tag?: string;
  font?: string;
  open?: boolean;
  wall?: string;
  /** which side the door is on, seen from the shop: 1 is its left, -1 its right */
  side?: 1 | -1;
}
/** how bright the inside of an unlit window is, by the light in the street */
const dim = (w: World) => {
  const e = w.env,
    lum = (c: any) => {
      const q = new THREE.Color(c);
      return 0.3 * q.r + 0.6 * q.g + 0.1 * q.b;
    };
  if (!e) return 0.3;
  if (e.deep) return 0.2;
  const k = e.hemi.i * lum(e.hemi.s) + (e.sun ? e.sun.i * lum(e.sun.c) * 0.25 : 0);
  return clamp(0.28 * k * k, 0.05, 0.6);
};
/**
 * A Main Street storefront facing +z, origin at the middle of its front wall. Everything that shines in it hangs on one light,
 * `out.light`: the window, the door, the rooms upstairs that are lit, the pool on the pavement. The neon has its own, `out.neon`.
 */
export function shop(w: World, x: number, z: number, yaw: number, o: ShopO) {
  const b = w.b,
    G = glowsOf(w),
    r = rng((o.seed ?? o.name.length) * 71 + 5),
    W = o.w ?? 8,
    D = o.d ?? 9,
    fl = o.fl ?? 2,
    H = 3.7 + (fl - 1) * 3.2 + 0.7,
    y = w.phys.height(x, z) + 0.14,
    asleep = o.asleep ?? !!w.obj.asleep,
    lit = !!o.lit || asleep,
    on = lit && !asleep;
  b.push().t(x, y, z).ry(yaw);
  const br = mat(o.wall || 'brick');
  b.use(br, o.brick || '#ffffff');
  if (!o.open) {
    /* starts exactly where the front wall ends (1.4 m in) and stops where the solid one does */
    b.box(0, -0.3, -D / 2 - 0.7, W, H + 0.3, D - 1.4);
    b.solid(0, -1, -D / 2, W, H + 1, D);
  }
  /* somewhere you can walk into has slim pillars, so they do not stand in the room */
  const pd = o.open ? 0.3 : 1.4;
  for (const s of [1, -1]) b.box(s * (W / 2 - 0.22), -0.3, -pd / 2, 0.44, 3.6, pd);
  b.box(0, 3.3, -0.7, W, H - 3.3, 1.4);
  b.use(M.white(), o.bg || '#1f3b38');
  b.box(0, 2.72, 0.03, W - 0.1, 0.95, 0.12);
  b.box(0, 3.62, 0.1, W + 0.08, 0.1, 0.3);
  board(b, 0, 3.17, 0.1, W * 0.86, 0.72, o.name, { bg: o.bg || '#1f3b38', fg: o.fg, sub: o.sub, frame: null, font: o.font }); // cornice
  b.use(mat('concrete'), '#c9c0ac');
  b.box(0, H - 0.18, 0.12, W + 0.1, 0.2, 0.34);
  small(b, () => {
    b.use(mat('concrete'), '#c9c0ac');
    for (let i = 0; i < W / 0.5; i++) lath(b, -W / 2 + 0.25 + i * 0.5, H - 0.36, 0.1, 0.16, 0.18, 0.2, 'flrb');
  });
  /* the door picks its side first: lit windows use up random numbers, and it used to change sides at night */
  const dx = (o.side ?? r.pick([-1, 1])) * (W / 2 - 1.25),
    wx = -Math.sign(dx) * 0.7,
    ww = W - 2.75,
    l = w.light(o.open ? 0 : wx, 1.9, 0.9, '#ffbe78', 15, 7, { tag: o.tag || 'shop', noPool: o.open || !lit });
  l.on = on;
  if (fl > 1)
    for (let f = 1; f < fl; f++)
      for (const px of W > 6.5 ? [-W * 0.32, 0, W * 0.32] : [-W * 0.24, W * 0.24]) {
        const up = r() < 0.4,
          c = r.pick(['#a8573a', '#8a7a4a', '#b0793a']),
          pic = r.pick(['plain', 'lamp', 'plant', 'cat', 'stairs']);
        window_(b, w, px, 4.35 + (f - 1) * 3.2, 0.03, 1.05, 1.75, { trim: '#d8cfba', lit: up && lit ? c : undefined, by: l, pic, i: 1.1 });
        small(b, () => b.use(mat('concrete'), '#b9b09c').box(px, 6.22 + (f - 1) * 3.2, 0.03, 1.4, 0.2, 0.12));
      }
  if (!o.open) {
    // display window and recessed door
    b.use(M.white(), o.bg || '#1f3b38');
    b.box(wx, -0.2, 0, ww + 0.1, 0.72, 0.14);
    for (const s of [1, -1]) b.box(wx + s * (ww / 2), 0.5, 0, 0.09, 2.25, 0.12);
    b.box(wx, 0.5, 0, 0.06, 2.25, 0.1);
    b.box(wx, 2.68, 0, ww, 0.08, 0.12);
    b.push().t(wx, 0.5, -0.06);
    const st: Stage = {
      G,
      l: lit ? l : null,
      b,
      W: ww - 0.08,
      H: 2.2,
      D: 1.26,
      r,
      dim: dim(w),
      day: o.day,
      name: o.name,
      hue: w.env?.deep ? '#5fa89c' : undefined,
    };
    (SHOWS[o.show || ''] || SHOWS.boxes)(st);
    b.pop();
    b.use(mat(null, { rough: 0.04, metal: 0.2, transparent: true, opacity: 0.16, env: 3, key: 'shopglass' }), '#bcd0d0');
    b.pic(wx, 1.6, 0.02, ww, 2.2);
    if (o.glass) {
      const gl = o.glass,
        t = cut('glass' + gl.join('|'), 512, 60 * gl.length + 30, (g, a, h) => {
          g.fillStyle = '#e2bd62';
          gl.forEach((q, i) => fit(g, q, a / 2, (h * (i + 0.55)) / gl.length, a * 0.94, i ? 34 : 60, i ? F.ov : F.cap, i ? 700 : 400));
        }),
        gw = Math.min(2.4, ww * 0.44);
      /* on the half next to the door, high up: a bar in the middle of a name reads badly */
      stick(b, t, wx + (Math.sign(dx) * ww) / 4, 2.66 - (gw * t.h) / t.w / 2, 0.03, gw, (gw * t.h) / t.w);
    }
    door_(b, dx, 0, -0.35, o.bg || '#1f3b38', { glass: true, lit, trim: '#d8cfba', by: [w, l] });
    if (o.card) {
      const cd = o.card,
        t = cut('card' + cd, 200, 150, (g, a, h) => {
          g.fillStyle = '#f3ead2';
          g.fillRect(4, 4, a - 8, h - 8);
          g.fillStyle = '#2a3a4a';
          const L = cd.split('|');
          L.forEach((q, i) => fit(g, q, a / 2, (h * (i + 0.6)) / (L.length + 0.2), a * 0.84, Math.min(44, (h / L.length) * 0.7), F.mk));
        });
      stick(b, t, dx - 0.04, 1.5, -0.32, 0.34, 0.255);
    }
    b.use(br, o.brick || '#ffffff');
    b.box(dx, 2.2, -0.2, 1.4, 0.6, 0.5);
    if (lit) G.pool(l, [wx, -0.09 + 0.02, 1.2], 6, '#ffb060', 0.2);
  }
  if (o.aw) {
    const [c1, c2] = o.aw,
      n = Math.round(W / 0.62);
    b.use(mat('fabric', { side: THREE.DoubleSide, rough: 0.95 }));
    for (let i = 0; i < n; i++) {
      const a = -W / 2 + 0.15 + (i * (W - 0.3)) / n,
        e = a + (W - 0.3) / n;
      b.col(i % 2 ? c1 : c2);
      b.quad([a, 2.28, 1.35], [e, 2.28, 1.35], [e, 2.8, 0.1], [a, 2.8, 0.1]);
      b.quad([a, 2.06, 1.36], [e, 2.06, 1.36], [e, 2.28, 1.35], [a, 2.28, 1.35]);
    }
    b.use(M.iron(), '#444');
    for (const s of [1, -1]) b.bar(s * (W / 2 - 0.2), 2.28, 1.34, s * (W / 2 - 0.2), 2.45, 0.05, 0.014);
  }
  let nl: LightDef | null = null;
  if (o.neon) {
    const [text, c] = o.neon;
    nl = w.light(-W * 0.12, 2.1, 0.7, c, 7, 5, { tag: o.tag || 'shop', fl: r() < 0.4 ? 'tube' : undefined });
    nl.on = on;
    neonSign(w, b, nl, text, c, -W * 0.12, 2.15, 0.05, 1.5, 0.47);
  }
  const front = b.world(0, 0, 1.6),
    out = { front, y, light: l, neon: nl, doorX: dx, W, D, H, door: b.world(dx, 0, 0.8) };
  b.pop();
  (w.obj.fronts ||= []).push(out);
  return out;
}
/** glass-tube lettering that belongs to a light. Its unlit tubes can be seen by day */
export function neonSign(
  w: World,
  b: Builder,
  l: LightDef | null,
  text: string,
  c: string,
  x: number,
  y: number,
  z: number,
  W: number,
  H: number,
  font = F.mk,
) {
  const n = neonCut(text, c, font);
  stick(b, n.tube, x, y, z, W, H);
  glowsOf(w).panel(l, b, '#ffffff', 2.4, (q) => q.pic(x, y, z + 0.004, W, H), { cut: n.light, add: true });
}
/**
 * The back of a shop, seen from the alley: door and step, a lamp with its moths, a window with bars, a downpipe, the meter, crates, and an
 * old name that never quite came off the bricks. Origin at the middle of the back wall, facing +z (away from the shop).
 */
export function back(
  w: World,
  x: number,
  z: number,
  yaw: number,
  W: number,
  o: {
    seed?: number;
    on?: boolean;
    name?: string;
    lamp?: boolean;
    h?: number;
    side?: 1 | -1;
    crates?: number;
    /** the light of the shop: the windows upstairs go on and off with it */
    up?: LightDef | null;
  } = {},
) {
  const b = w.b,
    r = rng((o.seed ?? 3) * 17 + 11),
    y = w.phys.height(x, z),
    q0 = r.s(),
    s = o.side ?? q0,
    dx = s * (W / 2 - 1.5),
    cast = b.cast;
  b.push().t(x, y, z).ry(yaw);
  b.cast = false;
  b.use(mat('concrete'), '#a8a090');
  b.box(dx, 0, 0.45, 1.5, 0.16, 0.9);
  door_(b, dx, 0.16, 0.03, r.pick(['#4a5a52', '#5a4a3c', '#6a3a30', '#3c4a5a']), { trim: '#8a8478' });
  b.use(M.iron(), '#6a706c');
  b.box(dx, 0.36, 0.06, 0.8, 0.3, 0.012);
  /* a downpipe with a splash under it */
  const px = -s * (W / 2 - 0.35);
  b.bar(px, 0.25, 0.1, px, (o.h ?? 6.4) - 0.3, 0.1, 0.05, 6);
  b.bar(px, 0.27, 0.1, px, 0.12, 0.34, 0.05, 6);
  /* a window with bars */
  if (W > 6) {
    const wx = -s * W * 0.12;
    b.use(M.white(), '#8a8272');
    b.box(wx, 1.55, 0.02, 1.2, 0.08, 0.14);
    b.box(wx, 2.45, 0.02, 1.2, 0.1, 0.1);
    b.use(mat(null, { rough: 0.05, metal: 0.4, env: 1.6, key: 'glassdark' }), '#10171b').pic(wx, 2.04, 0.012, 1.05, 0.84);
    b.use(M.iron(), '#3a3f3c');
    for (let i = 0; i < 6; i++) b.bar(wx - 0.45 + i * 0.18, 1.6, 0.06, wx - 0.45 + i * 0.18, 2.48, 0.06, 0.012, 4);
  }
  /* upstairs somebody lives */
  if ((o.h ?? 0) > 6) {
    const q = rng((o.seed ?? 3) * 29 + 5),
      n = W > 8.3 ? 3 : 2;
    for (let i = 0; i < n; i++)
      window_(b, w, (i - (n - 1) / 2) * (W / (n + 0.35)), 4.86, 0.03, 0.95, 1.4, {
        trim: '#9a9484',
        lit: o.up && q() < 0.62 ? q.pick(['#a8573a', '#8a7a4a', '#b0793a']) : undefined,
        by: o.up,
        pic: q.pick(['plain', 'lamp', 'kitchen', 'plant']),
        i: 1.2,
      });
  }
  /* gas meter, conduit */
  b.use(M.iron(), '#8a908a');
  const mx = -s * (W / 2 - 1.3);
  b.box(mx, 0.55, 0.14, 0.34, 0.42, 0.22, { r: 0.02 });
  b.bar(mx, 0.0, 0.14, mx, 0.56, 0.14, 0.02, 5);
  b.bar(mx + 0.12, 0.96, 0.08, mx + 0.12, 3.3, 0.08, 0.016, 5);
  /* crates that will be needed again one day */
  b.use(mat('plank'), '#9a7a52');
  const n = o.crates ?? r.i(1, 3),
    cx = dx - s * 1.35;
  for (let i = 0; i < n; i++) b.box(cx + (i % 2) * 0.12, i * 0.33, 0.42 + r.r(-0.05, 0.05), 0.56, 0.31, 0.4);
  if (n) b.solid(cx, 0, 0.42, 0.7, n * 0.33, 0.45, { nocam: true });
  if (o.name) {
    const nm = o.name,
      t = cut('ghost' + nm, 640, 130, (g, a, h) => {
        g.fillStyle = 'rgba(236,224,196,.62)';
        fit(g, nm, a / 2, h / 2, a * 0.96, 104, F.cap);
        g.globalCompositeOperation = 'destination-out';
        const q = rng(nm.length * 9 + 2);
        for (let i = 0; i < 900; i++) {
          g.fillStyle = `rgba(0,0,0,${q.r(0.3, 1)})`;
          g.fillRect(q() * a, Math.floor(q() * 13) * 10 + q.r(-1, 1), q.r(2, 30), q.r(1, 3));
        }
      });
    stick(b, t, 0, 3.9, 0.012, Math.min(W * 0.8, 5.6), Math.min(W * 0.8, 5.6) * 0.203, '#d8ccb4');
  }
  let l: LightDef | null = null;
  if (o.lamp !== false) {
    b.use(M.iron(), '#2b3532');
    b.bar(dx, 2.72, 0, dx, 2.8, 0.26, 0.018, 5);
    b.lathe(
      dx,
      2.66,
      0.28,
      [
        [0.17, 0],
        [0.12, 0.07],
        [0.04, 0.12],
        [0.001, 0.13],
      ],
      12,
    );
    const G = glowsOf(w),
      p = b.world(dx, 2.64, 0.28);
    l = w.light(dx, 2.5, 0.5, AMBER, 16, 8, { tag: 'back', moths: true, pri: 0.8 });
    l.on = !!o.on;
    G.bulbs.set(l, p);
    G.panel(l, b, '#ffc478', 7, (q) => q.sphere(dx, 2.64, 0.28, 0.05, 0.06, 0.05, 8, 6), { off: 0.03 });
    G.halo(l, p, 1.4, '#ffb566', 0.75);
    G.pool(l, [dx, 0.05, 0.9], 4, '#ffac55', 0.22);
  }
  b.cast = cast;
  if (n) shade(b, [[cx + 0.05, 0, 0.42, 0.5, n * 0.33 - 0.04, 0.34]]);
  b.pop();
  return l;
}
export function bench(b: Builder, x: number, y: number, z: number, yaw: number, solid = true) {
  b.push().t(x, y, z).ry(yaw);
  b.use(M.iron(), '#26302e');
  for (const s of [1, -1]) {
    b.box(s * 0.7, 0, 0.12, 0.05, 0.44, 0.05);
    b.box(s * 0.7, 0, -0.2, 0.05, 0.85, 0.05);
    b.box(s * 0.7, 0.42, -0.04, 0.05, 0.05, 0.42);
  }
  b.use(mat('plank'), '#8a6a48');
  for (let i = 0; i < 4; i++) b.box(0, 0.45, -0.14 + i * 0.105, 1.6, 0.032, 0.09);
  for (let i = 0; i < 3; i++) b.box(0, 0.55 + i * 0.12, -0.235, 1.6, 0.09, 0.03);
  if (solid) b.solid(0, 0, -0.04, 1.6, 0.8, 0.5, { nocam: true });
  b.pop();
}
export function bin(b: Builder, x: number, y: number, z: number) {
  b.use(mat('metal'), '#8a908c');
  b.cyl(x, y, z, 0.24, 0.29, 0.75, 14, { solid: { nocam: true } });
  b.cyl(x, y + 0.75, z, 0.31, 0.27, 0.06, 14);
  b.cyl(x, y + 0.81, z, 0.05, 0.05, 0.04, 8);
}
export function hydrant(b: Builder, x: number, y: number, z: number) {
  b.use(mat('metal', { rough: 0.7 }), '#c8402c');
  b.cyl(x, y, z, 0.13, 0.13, 0.07, 12);
  b.cyl(x, y + 0.07, z, 0.095, 0.09, 0.45, 12, { solid: { nocam: true } });
  b.sphere(x, y + 0.53, z, 0.11, 0.09, 0.11, 12, 8);
  b.col('#d8cfba');
  b.push()
    .t(x, y + 0.36, z)
    .rz(PI / 2);
  b.cyl(0, -0.16, 0, 0.045, 0.045, 0.32, 8);
  b.pop();
}
/**
 * A telephone booth, open towards +z. The handset hangs on its hook on a real cord, and the book hangs on a chain.
 * Gives back the floor of it; the telephone is at `w.obj.phone`, in the world.
 */
export function booth(w: World, x: number, z: number, yaw: number, lit = true, y = w.phys.height(x, z)) {
  const b = w.b,
    G = glowsOf(w);
  b.push().t(x, y, z).ry(yaw);
  b.use(mat('metal'), '#7d8a86');
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * 0.43, 0, sz * 0.43, 0.06, 2.25, 0.06);
  b.box(0, 2.15, 0, 0.95, 0.25, 0.95);
  b.box(0, 0, 0, 0.9, 0.05, 0.9);
  for (const sx of [1, -1]) b.box(sx * 0.43, 0, 0, 0.03, 0.5, 0.82);
  b.box(0, 0, -0.43, 0.82, 0.5, 0.03);
  const l = w.light(0, 2.05, 0, '#dff0e4', 7, 4, { tag: 'street', fl: 'tube' });
  l.on = lit;
  const s = cut('telephone', 320, 74, (g, a, h) => {
    g.fillStyle = '#23405a';
    g.fillRect(0, 0, a, h);
    g.fillStyle = '#f4efe0';
    fit(g, 'Telephone', a / 2, h / 2 + 3, a * 0.86, 54, F.ov, 800);
  });
  for (const a of [0, PI / 2, -PI / 2]) {
    b.push().ry(a);
    G.panel(l, b, '#ffffff', 1.25, (q) => q.pic(0, 2.28, 0.485, 0.72, 0.166), { cut: s, off: 0.45 });
    b.pop();
  }
  /* the ceiling plate that hums */
  G.panel(l, b, '#e6fff0', 1.6, (q) => q.quad([-0.3, 2.14, -0.2], [0.3, 2.14, -0.2], [0.3, 2.14, 0.2], [-0.3, 2.14, 0.2]), { off: 0.3 });
  b.use(mat(null, { rough: 0.04, metal: 0.2, transparent: true, opacity: 0.16, env: 3, key: 'shopglass' }), '#bcd0d0');
  for (const a of [PI / 2, -PI / 2, PI]) {
    b.push().ry(a);
    b.pic(0, 1.32, 0.43, 0.8, 1.64);
    b.pop();
  }
  b.use(M.white(), '#15181a');
  b.box(0, 1.15, -0.36, 0.24, 0.46, 0.12, { r: 0.015 });
  b.col('#8a9290');
  b.box(0, 1.5, -0.3, 0.2, 0.05, 0.02);
  b.box(0.05, 1.22, -0.295, 0.08, 0.1, 0.012);
  const face = cut('dialface', 96, 96, (g, a) => {
    g.fillStyle = '#c9cfcc';
    g.beginPath();
    g.arc(a / 2, a / 2, a / 2 - 2, 0, 7);
    g.fill();
    g.fillStyle = '#1c2022';
    for (let i = 0; i < 10; i++) {
      const q = 0.9 + i * 0.52;
      g.beginPath();
      g.arc(a / 2 + Math.cos(q) * 32, a / 2 + Math.sin(q) * 32, 6.5, 0, 7);
      g.fill();
    }
    g.fillStyle = '#efe6d0';
    g.beginPath();
    g.arc(a / 2, a / 2, 17, 0, 7);
    g.fill();
    g.fillStyle = '#2a2a2a';
    fit(g, '0117', a / 2, a / 2 + 1, 28, 15, F.ov, 800);
  });
  stick(b, face, 0.03, 1.4, -0.296, 0.13, 0.13);
  /* handset on its hook, and the cord */
  b.use(M.white(), '#1d2022');
  b.bar(-0.17, 1.26, -0.32, -0.17, 1.52, -0.32, 0.019, 6);
  for (const k of [1.25, 1.53]) b.cyl(-0.17, k - 0.022, -0.305, 0.034, 0.034, 0.045, 8);
  const cord: number[][] = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26,
      a = i * 1.9;
    cord.push([-0.17 + 0.13 * t + Math.cos(a) * 0.012, 1.23 - Math.sin(t * PI) * 0.3 + Math.sin(a) * 0.012, -0.315 + 0.02 * t]);
  }
  b.tube(cord, 0.006, 4, false);
  /* a shelf, and the book on its chain */
  b.use(mat('metal'), '#7d8a86');
  b.box(0.0, 1.02, -0.33, 0.66, 0.025, 0.2);
  b.use(M.white(), '#d9b23a');
  b.push().t(0.27, 0.74, -0.3).rz(0.12);
  b.box(0, 0, 0, 0.2, 0.27, 0.045);
  b.col('#e9e0c8');
  b.box(0.0, 0.006, 0, 0.206, 0.258, 0.036);
  b.pop();
  b.use(M.iron(), '#8a908c');
  b.bar(0.27, 1.02, -0.3, 0.26, 0.98, -0.3, 0.006, 4);
  b.solid(0, 0, -0.42, 0.95, 2.3, 0.1);
  for (const q of [1, -1]) b.solid(q * 0.45, 0, 0, 0.08, 2.3, 0.95);
  const p = b.world(0, 0, 0);
  w.obj.phone = b.world(0, 1.35, -0.3);
  w.obj.phonebook = b.world(0.27, 0.85, -0.3);
  b.pop();
  return p;
}
export function shed(w: World, x: number, z: number, yaw: number, o: { w?: number; d?: number; h?: number; col?: string; open?: boolean } = {}) {
  const b = w.b,
    W = o.w ?? 2.8,
    D = o.d ?? 2.4,
    H = o.h ?? 2.1,
    y = w.phys.height(x, z),
    c = o.col || '#9a8a72';
  b.push().t(x, y, z).ry(yaw);
  b.use(mat('board'), c);
  b.box(0, 0, 0, W, H, D);
  b.solid(0, 0, 0, W, H + 1, D);
  b.prism(
    [
      [-W / 2, H],
      [W / 2, H],
      [0, H + 0.7],
    ],
    -D / 2,
    D / 2,
  );
  b.use(mat('shingle'), '#4a4540');
  for (const s of [1, -1]) {
    b.push()
      .t(s * W * 0.27, H + 0.36, 0)
      .rz(-s * 0.49);
    b.box(0, -0.03, 0, W * 0.64, 0.07, D + 0.4);
    b.pop();
  }
  b.use(mat('board'), new THREE.Color(c).multiplyScalar(0.7));
  b.box(0, 0.02, D / 2 + 0.02, 0.9, 1.85, 0.05);
  b.use(M.iron(), '#333');
  b.box(0.32, 0.95, D / 2 + 0.06, 0.04, 0.14, 0.03);
  b.pop();
}
/** washing on a line; good to hide behind */
export function laundry(w: World, x0: number, z0: number, x1: number, z1: number, seed = 1) {
  const b = w.b,
    r = rng(seed * 9 + 2),
    L = Math.hypot(x1 - x0, z1 - z0),
    y = w.phys.height((x0 + x1) / 2, (z0 + z1) / 2),
    yaw = Math.atan2(-(z1 - z0), x1 - x0);
  b.push().t(x0, y, z0).ry(yaw);
  b.use(M.iron(), '#8a908c');
  for (const X of [0, L]) {
    b.cyl(X, 0, 0, 0.035, 0.035, 2, 8);
    b.box(X, 1.96, 0, 0.05, 0.05, 1.0);
  }
  b.use(mat(null, { rough: 0.9 }), '#ddd');
  b.bar(0, 1.98, 0, L, 1.98, 0, 0.006, 4);
  b.use(mat('fabric', { side: THREE.DoubleSide, sway: true, rough: 1, key: 'sheet' }));
  let X = 0.35;
  while (X < L - 0.7) {
    const sheet = r() < 0.62,
      W = sheet ? r.r(1.3, 1.9) : r.r(0.45, 0.7),
      H = sheet ? r.r(1.45, 1.7) : r.r(0.6, 0.85);
    if (X + W > L - 0.2) break;
    b.col(r.pick(['#e8e2d2', '#c8d4d2', '#d9b8a0', '#e0cf9a', '#b8c0a8']));
    const X0 = X;
    b.surf(6, 5, (u, v) => [X0 + u * W, 1.97 - v * H, 0.05 * Math.sin(u * 9 + X0) * v]);
    if (sheet) {
      const p = b.world(X + W / 2, 0, 0);
      w.phys.box(p.x, p.z, W, 0.12, y, y + 1.9, yaw, { nocam: true });
      w.hides.push({ p: b.world(X + W / 2, 0, 0.5), r: 1.1, yaw: yaw, low: false });
    }
    X += W + r.r(0.1, 0.35);
  }
  b.pop();
}
export function leafpile(w: World, x: number, z: number, r = 0.9) {
  const b = w.b,
    y = w.phys.height(x, z);
  b.use(mat('leaves'), '#e0b890');
  b.surf(
    18,
    6,
    (u, v) => {
      const a = u * TAU,
        q = (1 - v) * r * (1 + 0.14 * Math.sin(a * 3 + x));
      return [
        x + Math.cos(a) * q,
        y - 0.04 + 0.42 * r * Math.pow(1 - (q / (r * 1.15)) ** 2, 1.1) * (1 + 0.15 * Math.sin(a * 5 + v * 9)),
        z + Math.sin(a) * q,
      ];
    },
    { closed: true, us: 4, vs: 1.4, flip: true },
  );
}
export function barricade(b: Builder, x: number, y: number, z: number, yaw: number, text = 'Road closed') {
  b.push().t(x, y, z).ry(yaw);
  b.use(M.wood(), '#b8b0a0');
  for (const s of [1, -1]) {
    b.bar(s * 1.05, 0, 0.35, s * 1.05, 1.15, 0, 0.035, 5);
    b.bar(s * 1.05, 0, -0.35, s * 1.05, 1.15, 0, 0.035, 5);
  }
  const t = cut('barr', 512, 48, (g, w, h) => {
    for (let i = -2; i < 20; i++) {
      g.fillStyle = i % 2 ? '#e8e2d2' : '#c8502f';
      g.beginPath();
      g.moveTo(i * 34, h);
      g.lineTo(i * 34 + 34, h);
      g.lineTo(i * 34 + 62, 0);
      g.lineTo(i * 34 + 28, 0);
      g.fill();
    }
    age(g, w, h, 1.5);
  });
  for (const yy of [0.62, 0.98])
    for (const s of [1, -1]) {
      b.push()
        .t(0, yy, 0)
        .ry(s > 0 ? 0 : PI);
      stick(b, t, 0, 0, 0.02, 2.5, 0.2);
      b.pop();
    }
  if (text) board(b, 0, 1.36, 0.03, 1.15, 0.36, text, { bg: '#e8e2d2', fg: '#1c1712', font: F.ov, wt: 800, frame: '#8a7a66' });
  b.solid(0, 0, 0, 2.5, 1.2, 0.35, { nocam: true });
  b.pop();
}
export function guardrail(w: World, pts: number[][]) {
  const b = w.b;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i],
      [bx, bz] = pts[i + 1],
      L = Math.hypot(bx - ax, bz - az),
      n = Math.max(1, Math.round(L / 2));
    for (let k = 0; k <= n; k++) {
      const x = lerp(ax, bx, k / n),
        z = lerp(az, bz, k / n),
        y = w.phys.height(x, z);
      b.use(M.wood(), '#8a8072');
      b.cyl(x, y - 0.3, z, 0.075, 0.075, 1.0, 8);
      if (k < n) {
        const X = lerp(ax, bx, (k + 1) / n),
          Z = lerp(az, bz, (k + 1) / n),
          Y = w.phys.height(X, Z);
        b.use(mat('metal'), '#a4aaa6');
        for (const o of [0.42, 0.56]) b.bar(x, y + o, z, X, Y + o, Z, 0.055, 6);
      }
    }
    w.phys.box((ax + bx) / 2, (az + bz) / 2, L, 0.25, -6, w.phys.height((ax + bx) / 2, (az + bz) / 2) + 0.9, Math.atan2(-(bz - az), bx - ax), {
      nocam: true,
    });
  }
}
export function boat(b: Builder, x: number, y: number, z: number, yaw: number, col = '#2f5a5a', L = 3.6) {
  b.push().t(x, y, z).ry(yaw);
  b.use(mat('board', { side: THREE.DoubleSide }), col);
  b.surf(
    12,
    6,
    (u, v) => {
      const t = u * 2 - 1,
        wd = 0.72 * Math.sqrt(1 - Math.pow(clamp(t, -0.8, 1), 4) * 0.98) * (t < -0.8 ? 0.86 : 1),
        a = (v - 0.5) * PI;
      return [Math.sin(a) * wd * (0.7 + 0.3 * Math.abs(Math.sin(a))), 0.5 - Math.cos(a) * 0.46 + 0.12 * t * t, (t * L) / 2];
    },
    { us: 3, vs: 1 },
  );
  b.use(mat('plank'), '#b8a888');
  for (const k of [-0.28, 0.12, 0.6]) b.box(0, 0.36, k * L * 0.5, 1.15 * (1 - k * k * 0.5), 0.035, 0.22);
  b.solid(0, 0, 0, 1.3, 0.55, L, { nocam: true });
  b.pop();
}
export function dock(w: World, x: number, z: number, yaw: number, L: number, W = 1.8, y = 0.55) {
  const b = w.b;
  b.push().t(x, 0, z).ry(yaw);
  b.use(mat('plank'), '#9a9080');
  const n = Math.round(L / 0.2);
  shade(b, [[0, y - 0.036, L / 2, W - 0.02, 0.03, L]], () => {
    b.use(mat('plank'), '#9a9080');
    for (let i = 0; i < n; i++) lath(b, 0.01 * Math.sin(i * 3), y - 0.04, (i + 0.5) * (L / n), W, 0.04, L / n - 0.015, 'tlr');
    lath(b, 0, y - 0.04, L / 2, W, 0.04, L, 'bfk');
  });
  b.use(M.wood(), '#6a6052');
  for (let i = 0; i <= L / 2.4; i++)
    for (const s of [1, -1]) b.cyl(s * (W / 2 - 0.05), -4, i * 2.4 + 0.1, 0.085, 0.08, 4 + y + (i % 2 ? 0.05 : 0.6), 8);
  for (const s of [1, -1]) b.box(s * (W / 2 - 0.12), y - 0.2, L / 2, 0.08, 0.15, L);
  b.solid(0, -4, L / 2, W, 4 + y, L);
  b.pop();
}
export const hills = (w: World, R: number, h: number, col: string, a0 = 0, a1 = TAU, y = -1, seed = 3) => {
  const b = w.b,
    ch = b.chunk;
  b.chunk = 0;
  const cs = b.cast;
  b.cast = false;
  b.use(mat(null, { rough: 1, key: 'hills' }), col);
  b.surf(
    90,
    3,
    (u, v) => {
      const a = lerp(a0, a1, u),
        n = fbm(u * 14 + seed, seed, 5),
        H = (h * (0.35 + 0.9 * n) + 1.2 * noise2(u * 420, seed)) * (a1 - a0 > 6.2 ? 1 : smooth(0, 0.14, u) * smooth(1, 0.86, u));
      return [Math.sin(a) * (R + v * 12), y + H * (v === 0 ? 0 : v < 0.5 ? 0.6 : v < 0.9 ? 1 : 0.7), Math.cos(a) * (R + v * 12)];
    },
    { flip: true },
  );
  b.surf(90, 3, (u, v) => {
    const a = lerp(a0, a1, u),
      n = fbm(u * 14 + seed, seed, 5),
      H = (h * (0.35 + 0.9 * n) + 1.2 * noise2(u * 420, seed)) * (a1 - a0 > 6.2 ? 1 : smooth(0, 0.14, u) * smooth(1, 0.86, u));
    return [Math.sin(a) * (R + v * 12), y + H * (v === 0 ? 0 : v < 0.5 ? 0.6 : v < 0.9 ? 1 : 0.7), Math.cos(a) * (R + v * 12)];
  });
  b.chunk = ch;
  b.cast = cs;
};
void smooth;
