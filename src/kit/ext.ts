import * as THREE from 'three';
import type { Builder } from '../gfx/builder';
import { Builder as B2 } from '../gfx/builder';
import { mat, glow } from '../gfx/materials';
import { halo, cone, pool } from '../gfx/fx';
import { board, curtainTex, paint, fit, F, age, neon } from './signs';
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
/** strip along a polyline, draped on the terrain */
export function strip(
  w: World,
  pts: number[][],
  wd: number,
  o: { m?: THREE.Material; col?: any; y?: number; step?: number; crown?: number; off?: number; edge?: number } = {},
) {
  const b = w.b,
    S = o.step ?? 2,
    y0 = o.y ?? 0.03;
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
    y = o.y ?? w.phys.height(x, z),
    h = o.h ?? 4.05;
  b.push().t(x, y, z).ry(yaw);
  b.use(M.iron(), '#2b3532');
  b.cyl(0, 0, 0, 0.1, 0.075, 0.5, 10);
  b.cyl(0, 0.5, 0, 0.055, 0.045, h - 0.75, 10, { cap: false });
  b.cyl(0, 0.48, 0, 0.085, 0.085, 0.05, 10);
  const p: number[][] = [];
  for (let i = 0; i <= 10; i++) {
    const a = PI - (i / 10) * PI * 0.94;
    p.push([0, h - 0.28 + Math.sin(a) * 0.34, 0.36 + Math.cos(a) * 0.36]);
  }
  b.tube(p, 0.032, 8);
  const sh = mat(null, { rough: 0.4, side: THREE.DoubleSide, key: 'enamel' });
  b.use(sh, '#2c3b38');
  b.lathe(
    0,
    h - 0.42,
    0.71,
    [
      [0.235, -0.02],
      [0.225, 0],
      [0.15, 0.075],
      [0.075, 0.125],
      [0.05, 0.17],
      [0.001, 0.18],
    ],
    20,
  );
  b.solid(0, 0, 0, 0.24, 4, 0.24, { nocam: true });
  const bp = b.world(0, h - 0.46, 0.71);
  b.pop();
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), glow(o.col || '#ffbf70', 8));
  bulb.scale.y = 1.2;
  bulb.position.copy(bp);
  w.scene.add(bulb);
  const hl = halo(o.col || '#ffae5c', 2.1, 0.85);
  hl.position.copy(bp);
  w.scene.add(hl);
  const cn = cone(o.col || '#ffb868', 1.9, h - 0.4, 0.15, 0.2);
  cn.position.copy(bp);
  cn.userData.i = 0.15;
  w.scene.add(cn);
  const gy = w.phys.ground(bp.x, bp.z, y + 0.4);
  const dc = pool(o.col || '#ffac55', 7.5, 0.24);
  dc.position.set(bp.x, gy + 0.03, bp.z);
  w.scene.add(dc);
  const l = w.light(0, 0, 0, o.col || AMBER, o.i ?? 78, 17, {
    mesh: bulb,
    halo: hl,
    cone: cn,
    decal: dc,
    tag: o.tag || 'street',
    moths: o.moths !== false,
    fl: o.fl,
  });
  l.p.set(bp.x, bp.y - 0.25, bp.z);
  l.on = o.on !== false && !o.dead;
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
/** a window on a wall facing +z at (x,y,z): frame, sash, sill, and either a lit room or dark glass */
export function window_(
  b: Builder,
  w: World | null,
  x: number,
  y: number,
  z: number,
  W: number,
  H: number,
  o: { lit?: boolean | string; trim?: string; cur?: string; tag?: string; shut?: string; i?: number; dark?: string } = {},
) {
  b.use(M.white(), o.trim || '#e8e0cc');
  const f = 0.075;
  b.box(x, y + H, z, W + 0.24, 0.11, 0.09);
  b.box(x, y - 0.07, z + 0.03, W + 0.26, 0.07, 0.15);
  for (const s of [1, -1]) b.box(x + s * (W / 2 + f / 2), y, z, f, H, 0.07);
  b.box(x, y + H / 2 - 0.025, z - 0.005, W, 0.05, 0.05);
  b.box(x, y, z - 0.012, 0.028, H, 0.035);
  if (o.lit) {
    const m = glow('#ffffff', o.i ?? 1.5, { map: curtainTex(typeof o.lit === 'string' ? o.lit : o.cur || '#b0793a') });
    if (w && o.tag) {
      const q = new B2();
      q.M.copy(b.M);
      q.use(m);
      q.pic(x, y + H / 2, z - 0.02, W, H);
      const g = q.build(w.scene);
      w.light(x, y + H / 2, z + 0.7, WARM, 6, 5, { mesh: g.children[0] as THREE.Mesh, tag: o.tag, pri: 0.7 });
    } else {
      b.use(m);
      b.pic(x, y + H / 2, z - 0.02, W, H);
    }
  } else {
    b.use(mat(null, { rough: 0.05, metal: 0.4, env: 1.6, key: 'glassdark' }), o.dark || '#10171b');
    b.pic(x, y + H / 2, z - 0.02, W, H);
    b.use(mat('curtain', { rough: 1 }), '#3a3630');
  }
  if (o.shut) {
    b.use(mat(null, { rough: 0.7 }), o.shut);
    for (const s of [1, -1]) {
      b.box(x + s * (W / 2 + 0.32), y - 0.03, z, 0.36, H + 0.08, 0.04);
      for (let i = 0; i < 9; i++) b.box(x + s * (W / 2 + 0.32), y + 0.06 + (i * (H - 0.1)) / 9, z + 0.018, 0.28, 0.02, 0.02);
    }
  }
}
export function door_(
  b: Builder,
  x: number,
  y: number,
  z: number,
  col: string,
  o: { trim?: string; glass?: boolean; lit?: boolean; w?: number; h?: number } = {},
) {
  const W = o.w ?? 0.95,
    H = o.h ?? 2.08;
  b.use(M.white(), o.trim || '#e8e0cc');
  b.box(x, y + H, z, W + 0.26, 0.13, 0.1);
  for (const s of [1, -1]) b.box(x + s * (W / 2 + 0.06), y, z, 0.12, H, 0.09);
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
    b.box(x + px * W, y + py, z + 0.012, pw * W * 1.1, ph, 0.012);
  if (o.glass) {
    b.use(o.lit ? glow('#ffc878', 1.3) : mat(null, { rough: 0.05, metal: 0.4, env: 1.6, key: 'glassdark' }), '#131a1e');
    b.pic(x, y + 1.42, z + 0.022, W * 0.66, 0.85);
  }
  b.use(M.chrome(), '#c9a85a');
  b.sphere(x + W * 0.4, y + 1.0, z + 0.06, 0.035, 0.035, 0.035, 10, 7);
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
  if (o.chim ?? r() < 0.7) {
    const cx = r.pick([-1, 1]) * W * 0.3;
    b.use(mat('brick'));
    b.box(cx, H - 0.3, -D * 0.12, 0.75, rise + 1.3, 0.6);
    b.use(mat('concrete'), '#aaa');
    b.box(cx, H + rise + 1.0, -D * 0.12, 0.88, 0.09, 0.73);
    b.use(mat(null, { rough: 0.9 }), '#6a3a28');
    b.cyl(cx, H + rise + 1.09, -D * 0.12, 0.12, 0.1, 0.3, 10);
  }
  // windows all round
  const tag = o.tag,
    L = o.lit ?? 0.35;
  const win = (px: number, py: number, pz: number, a: number, ww = 1.0, wh = 1.4) => {
    b.push().t(px, py, pz).ry(a);
    const lit = !o.ruin && r() < L;
    window_(b, w, 0, 0, 0.03, ww, wh, {
      trim,
      lit: lit ? r.pick(['#b0793a', '#a8573a', '#8a7a4a', '#c79a5a']) : undefined,
      tag: lit ? tag : undefined,
      shut: o.shut && a === 0 ? o.shut : undefined,
      dark: o.ruin ? '#050708' : undefined,
    });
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
    });
  b.use(mat('plank'), '#8f8676');
  b.box(px, base - 0.09, pz, pw, 0.09, pd);
  b.solid(px, -1, pz, pw, base + 1, pd);
  b.use(M.white(), trim);
  b.box(px, base - 0.3, D / 2 + pd - 0.03, pw, 0.22, 0.05);
  b.use(mat('plank'), '#4a453c');
  for (let i = 0; i < pw / 0.22; i++) b.box(px - pw / 2 + 0.11 + i * 0.22, -0.1, D / 2 + pd - 0.06, 0.05, base - 0.15, 0.03);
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
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 9), glow('#ffc478', 9));
  bulb.position.copy(bp);
  w.scene.add(bulb);
  const hl = halo('#ffb566', 1.3, 0.8);
  hl.position.copy(bp);
  w.scene.add(hl);
  const l = w.light(0, 0, 0, WARM, 17, 10, { mesh: bulb, halo: hl, tag: o.porchTag || 'porch', moths: true });
  l.p.copy(b.world(lx, ly - 0.05, lz + 0.35));
  l.on = !!o.porchOn;
  if (o.num) {
    b.use(M.chrome(), '#b89a5a');
    const t = paint('num' + o.num, 128, 64, (g, a, h) => {
      g.fillStyle = '#23302e';
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#e8d8a8';
      fit(g, o.num!, a / 2, h / 2 + 3, a * 0.86, 46, F.ov, 800);
    });
    b.use(mat(null, { map: t, rough: 0.5, key: 'n' + o.num }));
    b.pic(doorX - 0.78, base + 1.75, D / 2 + 0.012, 0.3, 0.15);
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
    7,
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
    const t = paint('mb' + name, 256, 64, (g, w, h) => {
      g.fillStyle = '#9aa09c';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#23302e';
      fit(g, name, w / 2, h / 2 + 2, w * 0.9, 44, F.mk);
    });
    b.use(mat(null, { map: t, rough: 0.6, key: 'mb' + name }));
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.106, 1.1, 0)
        .ry((s * PI) / 2);
      b.pic(0, 0, 0, 0.4, 0.1);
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
    b.use(mat('board'), col);
    for (let k = 0; k < n; k++) b.box((k + 0.5) * (L / n), 0, 0, 0.148, h + r.r(-0.03, 0.03), 0.022, {});
    for (let k = 0; k <= Math.round(L / 2.4); k++) b.box((k * L) / Math.max(1, Math.round(L / 2.4)), -0.2, -0.06, 0.1, h + 0.1, 0.1);
    b.box(L / 2, 0.3, -0.03, L, 0.08, 0.04);
    b.box(L / 2, h - 0.35, -0.03, L, 0.08, 0.04);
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
  goods?: string;
  seed?: number;
  tag?: string;
  font?: string;
  open?: boolean;
  wall?: string;
  /** which side the door is on, seen from the shop: 1 is its left, -1 its right */
  side?: 1 | -1;
}
/** a Main Street storefront facing +z, origin at the middle of its front wall */
export function shop(w: World, x: number, z: number, yaw: number, o: ShopO) {
  const b = w.b,
    r = rng((o.seed ?? o.name.length) * 71 + 5),
    W = o.w ?? 8,
    D = o.d ?? 9,
    fl = o.fl ?? 2,
    H = 3.7 + (fl - 1) * 3.2 + 0.7,
    y = w.phys.height(x, z) + 0.14;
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
  for (let i = 0; i < W / 0.5; i++) b.box(-W / 2 + 0.25 + i * 0.5, H - 0.36, 0.1, 0.16, 0.18, 0.2);
  /* the door picks its side first: lit windows use up random numbers, and it used to change sides at night */
  const dx = (o.side ?? r.pick([-1, 1])) * (W / 2 - 1.25);
  if (fl > 1)
    for (let f = 1; f < fl; f++)
      for (const px of W > 6.5 ? [-W * 0.32, 0, W * 0.32] : [-W * 0.24, W * 0.24]) {
        const lit = o.lit && r() < 0.35;
        window_(b, null, px, 4.35 + (f - 1) * 3.2, 0.03, 1.05, 1.75, {
          trim: '#d8cfba',
          lit: lit ? r.pick(['#a8573a', '#8a7a4a', '#b0793a']) : undefined,
          i: 1.1,
        });
        b.use(mat('concrete'), '#b9b09c');
        b.box(px, 6.22 + (f - 1) * 3.2, 0.03, 1.4, 0.2, 0.12);
      }
  if (!o.open) {
    // display window and recessed door
    const wx = -Math.sign(dx) * 0.7,
      ww = W - 2.75;
    b.use(M.white(), o.bg || '#1f3b38');
    b.box(wx, -0.2, 0, ww + 0.1, 0.72, 0.14);
    for (const s of [1, -1]) b.box(wx + s * (ww / 2), 0.5, 0, 0.09, 2.25, 0.12);
    b.box(wx, 0.5, 0, 0.06, 2.25, 0.1);
    b.box(wx, 2.68, 0, ww, 0.08, 0.12);
    const back = paint('disp' + o.name + (o.lit ? 1 : 0), 512, 256, (g, a, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#e8bd7c');
      q.addColorStop(1, '#8a5a32');
      g.fillStyle = q;
      g.fillRect(0, 0, a, h);
      for (let s = 0; s < 3; s++) {
        g.fillStyle = '#5a3a20';
        g.fillRect(0, 70 + s * 62, a, 6);
        let X = 6;
        while (X < a - 10) {
          const bw = r.r(12, 34),
            bh = r.r(20, 52);
          g.fillStyle = r.pick(['#a83a2c', '#2f5a5a', '#d9a03a', '#e8dcc0', '#4a5a34', '#6a3a4a', '#c8702c']);
          g.fillRect(X, 70 + s * 62 - bh, bw, bh);
          g.fillStyle = 'rgba(255,255,255,.3)';
          g.fillRect(X + 2, 70 + s * 62 - bh * 0.6, bw - 4, 4);
          X += bw + r.r(2, 10);
        }
      }
      g.fillStyle = 'rgba(20,8,2,.25)';
      g.fillRect(0, 0, a, 12);
    });
    b.use(o.lit ? glow('#fff', 1.0, { map: back }) : mat(null, { map: back, rough: 0.9, key: 'db' + o.name }));
    b.pic(wx, 1.6, -1.25, ww, 2.2);
    b.use(mat('plank'), '#7a6248');
    b.box(wx, 0.42, -0.65, ww, 0.06, 1.25);
    b.use(M.white(), '#d8c8a4');
    for (const s of [1, -1])
      b.quad(
        [wx + s * ww * 0.5, 0.48, s > 0 ? 0 : -1.25],
        [wx + s * ww * 0.5, 0.48, s > 0 ? -1.25 : 0],
        [wx + s * ww * 0.5, 2.7, s > 0 ? -1.25 : 0],
        [wx + s * ww * 0.5, 2.7, s > 0 ? 0 : -1.25],
      );
    const gd = o.goods || 'box';
    for (let i = 0; i < 6; i++) {
      const gx = wx - ww * 0.4 + (i * ww * 0.8) / 5,
        gz = r.r(-0.85, -0.3),
        s = r.r(0.16, 0.3);
      b.use(mat(null, { rough: 0.6 }), r.pick(['#a83a2c', '#2f5a5a', '#d9a03a', '#e8dcc0', '#4a5a34', '#c8702c']));
      if (gd === 'pumpkin' && i % 2) pumpkin(b, gx, 0.48, gz, s * 0.8);
      else if (gd === 'round') b.cyl(gx, 0.48, gz, s * 0.5, s * 0.5, s * 1.4, 12);
      else b.box(gx, 0.48, gz, s, s * r.r(0.8, 1.6), s * 0.7, { r: 0.012 });
    }
    b.use(mat(null, { rough: 0.04, metal: 0.2, transparent: true, opacity: 0.16, env: 3, key: 'shopglass' }), '#bcd0d0');
    b.pic(wx, 1.6, 0.02, ww, 2.2);
    door_(b, dx, 0, -0.35, o.bg || '#1f3b38', { glass: true, lit: o.lit, trim: '#d8cfba' });
    b.use(br, o.brick || '#ffffff');
    b.box(dx, 2.2, -0.2, 1.4, 0.6, 0.5);
    if (o.lit) {
      const l = w.light(wx, 1.9, 0.9, '#ffbe78', 15, 7, { tag: o.tag || 'shop' });
      const dc = pool('#ffb060', 6, 0.2);
      const p = b.world(wx, -0.09, 1.2);
      dc.position.copy(p);
      dc.rotation.z = yaw;
      w.scene.add(dc);
      l.decal = dc;
    }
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
  if (o.neon) {
    const m = neon(o.neon[0], o.neon[1]);
    const q = new B2();
    q.M.copy(b.M);
    q.use(m);
    q.pic(-W * 0.12, 2.15, 0.05, 1.5, 0.47);
    const g = q.build(w.scene);
    const l = w.light(-W * 0.12, 2.1, 0.7, o.neon[1], 7, 5, {
      mesh: g.children[0] as THREE.Mesh,
      tag: o.tag || 'shop',
      fl: r() < 0.4 ? 'tube' : undefined,
    });
    l.on = !!o.lit;
  }
  const front = b.world(0, 0, 1.6);
  b.pop();
  return { front, y };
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
export function booth(w: World, x: number, z: number, yaw: number, lit = true) {
  const b = w.b,
    y = w.phys.height(x, z);
  b.push().t(x, y, z).ry(yaw);
  b.use(mat('metal'), '#7d8a86');
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * 0.43, 0, sz * 0.43, 0.06, 2.25, 0.06);
  b.box(0, 2.15, 0, 0.95, 0.25, 0.95);
  board(b, 0, 2.28, 0.485, 0.7, 0.16, 'Telephone', { bg: '#23405a', font: F.ov, wt: 800, frame: null, lit: lit ? 1.2 : undefined });
  b.use(mat(null, { rough: 0.04, transparent: true, opacity: 0.14, env: 3, key: 'shopglass' }), '#bcd0d0');
  for (const a of [PI / 2, -PI / 2, PI]) {
    b.push().ry(a);
    b.pic(0, 1.25, 0.43, 0.8, 1.8);
    b.pop();
  }
  b.use(mat(null, { rough: 0.4 }), '#15181a');
  b.box(0, 1.15, -0.36, 0.22, 0.42, 0.12, { r: 0.015 });
  b.solid(0, 0, -0.42, 0.95, 2.3, 0.1);
  for (const s of [1, -1]) b.solid(s * 0.45, 0, 0, 0.08, 2.3, 0.95);
  const l = w.light(0, 2.05, 0, '#dff0e4', 7, 4, { tag: 'street', fl: 'tube' });
  l.on = lit;
  const p = b.world(0, 0, 0);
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
  const t = paint('barr', 512, 48, (g, w, h) => {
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
  b.use(mat(null, { map: t, rough: 0.7, key: 'barr' }));
  for (const yy of [0.62, 0.98])
    for (const s of [1, -1]) {
      b.push()
        .t(0, yy, 0)
        .ry(s > 0 ? 0 : PI);
      b.pic(0, 0, 0.02, 2.5, 0.2);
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
  for (let i = 0; i < n; i++) b.box(0.01 * Math.sin(i * 3), y - 0.04, (i + 0.5) * (L / n), W, 0.04, L / n - 0.015);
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
