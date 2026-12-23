// The building: a two-bay garage from the twenties with a loft under the roof. Walls, floors, doors, windows, roof, and the way up.
import * as THREE from 'three';
import * as N from '../../kit/int';
import { Builder } from '../../gfx/builder';
import { cone, motes, pool } from '../../gfx/fx';
import { glow, mat } from '../../gfx/materials';
import { C, clamp, lerp, PI, rng, smooth, TAU, V } from '../../core/util';
import type { World } from '../../core/world';
import { F, HATCH, HOLE, KNEE, LoftV, RAFTERS, RIDGE, roofAt, ROUND, SLOPE, X, Z } from './plan';
import { lit, M } from './mats';
import { stick } from './paper';
/**
 * The light in the round window: towards it. The window looks east, down the whole of Main Street, so the morning sun comes in by itself (`sat`).
 * At four in the afternoon the sun is behind the house; what comes in then is the west window of the church, handing it back.
 */
export const SUN: Record<LoftV, number[]> = {
  mon: [-0.5, 0.42, 0.76],
  tue: [-0.4, 0.72, 0.56],
  sat: [-0.4, 0.31, 0.86],
  week: [-0.6, 0.22, 0.77],
  night: [-0.34, 0.5, 0.8],
};
/** a flat wall of upright boards in the z plane with a gable on top and one round hole. `s` 1: seen from -z, -1: seen from +z */
function gable(
  b: Builder,
  z: number,
  s: number,
  y0: number,
  top: (x: number) => number,
  holes: { x: number; y: number; r?: number; w?: number; h?: number }[],
) {
  /* built from upright strips, each cut where a hole is. Round a round hole they are finer and cut at a slant, so that a thin frame covers the edge */
  const xs: number[] = [],
    n = 96,
    dx = (2 * X) / n;
  for (let i = 0; i < n; i++) {
    const a = -X + i * dx,
      k = holes.some((h) => h.r && a + dx > h.x - h.r - 1e-6 && a < h.x + h.r + 1e-6) ? 5 : 1;
    for (let j = 0; j < k; j++) xs.push(a + (j * dx) / k);
  }
  xs.push(X);
  const half = (h: { x: number; r?: number }, x: number) => Math.sqrt(Math.max(0, h.r! * h.r! - (x - h.x) ** 2));
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i],
      c = xs[i + 1],
      m = (a + c) / 2,
      /* below and above a hole, at the left and at the right edge of this strip */
      cut: [number, number, number, number][] = [];
    for (const h of holes) {
      if (h.r) {
        if (Math.abs(m - h.x) < h.r) cut.push([h.y - half(h, a), h.y - half(h, c), h.y + half(h, a), h.y + half(h, c)]);
      } else if (Math.abs(m - h.x) < h.w! / 2) cut.push([h.y, h.y, h.y + h.h!, h.y + h.h!]);
    }
    cut.sort((p, q) => p[0] - q[0]);
    let ya = y0,
      yc = y0;
    const strip = (ta: number, tc: number) => {
      if (Math.max(ta - ya, tc - yc) < 0.002) return;
      const t = 1 / 2,
        q: number[][] = [
          [a, ya, z],
          [c, yc, z],
          [c, tc, z],
          [a, ta, z],
        ],
        w = q.flatMap((o) => [o[0] * t, o[1] * t]);
      if (s > 0) b.quad(q[1], q[0], q[3], q[2], [w[2], w[3], w[0], w[1], w[6], w[7], w[4], w[5]]);
      else b.quad(q[0], q[1], q[2], q[3], w);
    };
    for (const [pa, pc, qa, qc] of cut) {
      strip(pa, pc);
      ya = qa;
      yc = qc;
    }
    strip(top(a), top(c));
  }
}
/** a ring in the z plane */
const ring = (b: Builder, x: number, y: number, z: number, r: number, t: number, d: number, n = 40) => {
  b.push().t(x, y, z);
  b.surf(
    n,
    4,
    (u, v) => {
      const a = u * TAU,
        [R, zz] = [
          [r, -d / 2],
          [r + t, -d / 2],
          [r + t, d / 2],
          [r, d / 2],
          [r, -d / 2],
        ][Math.round(v * 4)];
      return [Math.sin(a) * R, Math.cos(a) * R, zz];
    },
    { closed: true, flip: true, us: 4 },
  );
  b.pop();
};
/** a door that rolls up, in four sections, `k` of the way open (0 shut, 1 up under the ceiling) */
export function bayDoor(w: World, x: number, k: number, col: string, o: { sky?: THREE.Color; dirty?: number } = {}) {
  const b = w.b,
    W = 3.0,
    H = 2.56,
    n = 4,
    ph = H / n,
    up = k * H;
  /* s: how far along the track, from the floor */
  const at = (s: number): [number, number, number] => {
    if (s <= H - 0.12) return [s, Z - 0.02, 0];
    const q = s - (H - 0.12),
      R = 0.32,
      L = (R * PI) / 2;
    if (q < L) {
      const a = q / R;
      return [H - 0.12 + Math.sin(a) * R * 0.55, Z - 0.02 - (1 - Math.cos(a)) * R, a];
    }
    return [H - 0.12 + R * 0.55, Z - 0.02 - R - (q - L), PI / 2];
  };
  for (let i = 0; i < n; i++) {
    const [y, z, a] = at(up + (i + 0.5) * ph);
    b.push().t(x, y, z).rx(-a);
    b.use(M.paint(), col);
    b.box(0, -ph / 2 + 0.006, 0, W, ph - 0.012, 0.045, { r: 0.006 });
    b.col(C(col).multiplyScalar(0.82));
    for (let j = 0; j < 4; j++) {
      const px = -W / 2 + ((j + 0.5) * W) / 4;
      if (i === 2 && o.sky) {
        b.use(M.shine(), o.sky);
        b.box(px, -0.17, -0.0235, 0.56, 0.34, 0.004);
        b.use(M.paint(), C(col).multiplyScalar(0.7));
        b.box(px, -0.17, -0.027, 0.02, 0.34, 0.012);
        for (const s of [1, -1]) {
          b.box(px, s * 0.17 - 0.012, -0.027, 0.6, 0.024, 0.014);
          b.box(px + s * 0.29, -0.17, -0.027, 0.024, 0.34, 0.014);
        }
      } else b.box(px, -ph / 2 + 0.1, -0.025, 0.58, ph - 0.2, 0.012, { r: 0.004 });
    }
    b.pop();
  }
  b.use(M.steel(), '#8a8c84');
  for (const s of [1, -1]) {
    const X0 = x + s * (W / 2 + 0.035);
    b.box(X0, 0, Z - 0.05, 0.05, H - 0.1, 0.06);
    b.box(X0, H + 0.06, Z - 1.6, 0.05, 0.05, 2.6);
    b.bar(X0, H + 0.1, Z - 2.7, X0, F - 0.2, Z - 2.7, 0.012, 5);
    b.box(X0, H + 0.06, Z - 0.2, 0.05, 0.05, 0.4);
  }
  b.bar(x - W / 2, H + 0.26, Z - 0.16, x + W / 2, H + 0.26, Z - 0.16, 0.028, 8);
  /* the handle, and the rope he pulls it down with */
  const [hy, hz] = at(up + 0.2);
  b.box(x, hy, hz - 0.05, 0.16, 0.03, 0.04);
  if (k < 0.95) w.phys.box(x, Z, W, 0.14, Math.max(0, up - 0.05), H + 0.4, 0);
  /* nobody rolls out under it */
  if (k > 0.05) w.phys.box(x, Z + 0.1, W, 0.1, -0.2, H + 0.4, 0, { nocam: true, tag: 'bay' });
  return up;
}
export interface Shell {
  door: N.Door;
  hatch: { open(k?: number): void; shut(): void; snap(k: number): void; k: number; p: THREE.Vector3 };
  beam: THREE.Mesh | null;
  dust: ReturnType<typeof motes>;
}
export function shell(w: World, v: LoftV): Shell {
  const b = w.b,
    r = rng(1922),
    day = v !== 'night' && v !== 'week',
    sky = { mon: '#e8dcc0', tue: '#c8d0d0', sat: '#dce4e8', week: '#5a5478', night: '#2c3a5a' }[v],
    out = lit(sky, v === 'night' ? 0.5 : v === 'week' ? 0.7 : 1.15);
  w.phys.bounds = [-X + 0.05, -Z + 0.05, X - 0.05, 9];
  w.phys.height = (_x, z) => (z > Z + 0.1 ? -0.1 : 0);
  // ---------- the garage: slab, pit, block walls painted twice
  const slab = (x0: number, z0: number, x1: number, z1: number) => {
    b.quad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], [x0 / 3, -z1 / 3, x1 / 3, -z1 / 3, x1 / 3, -z0 / 3, x0 / 3, -z0 / 3]);
    w.phys.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, -0.4, 0);
  };
  const PX0 = 2.15,
    PX1 = 3.05,
    PZ0 = 0.1,
    PZ1 = 3.5,
    PD = -1.35;
  b.use(M.concrete(), '#b0a898');
  slab(-X, -Z, X, PZ0);
  slab(-X, PZ0, PX0, PZ1);
  slab(PX1, PZ0, X, PZ1);
  slab(-X, PZ1, X, Z + 0.1);
  /* the pit */
  b.use(M.concrete(), '#8a8478');
  b.quad([PX0, PD, PZ0], [PX0, PD, PZ1], [PX0, 0, PZ1], [PX0, 0, PZ0]);
  b.quad([PX1, PD, PZ1], [PX1, PD, PZ0], [PX1, 0, PZ0], [PX1, 0, PZ1]);
  b.quad([PX1, PD, PZ0], [PX0, PD, PZ0], [PX0, 0, PZ0], [PX1, 0, PZ0]);
  b.quad([PX0, PD, PZ1], [PX1, PD, PZ1], [PX1, 0, PZ1], [PX0, 0, PZ1]);
  b.quad([PX0, PD, PZ1], [PX1, PD, PZ1], [PX1, PD, PZ0], [PX0, PD, PZ0]);
  b.use(mat(null, { rough: 0.12, env: 0.4, key: 'pitwater' }), '#0d1412');
  b.quad([PX0, PD + 0.12, PZ1], [PX1, PD + 0.12, PZ1], [PX1, PD + 0.12, PZ0], [PX0, PD + 0.12, PZ0]);
  b.use(M.steel(), '#c9a03a');
  for (const x of [PX0 - 0.03, PX1 + 0.03]) b.box(x, 0.001, (PZ0 + PZ1) / 2, 0.07, 0.02, PZ1 - PZ0 + 0.14);
  for (const z of [PZ0 - 0.03, PZ1 + 0.03]) b.box((PX0 + PX1) / 2, 0.001, z, PX1 - PX0 + 0.13, 0.02, 0.07);
  /* planks over most of it, so that nobody breaks a leg; the frog has the rest */
  for (let i = 0; i < 9; i++) {
    b.push()
      .t((PX0 + PX1) / 2 + r.r(-0.02, 0.02), 0.022, PZ0 + 0.13 + i * 0.262)
      .ry(r.r(-0.02, 0.02));
    b.use(M.wood(), C('#8a6c48').multiplyScalar(r.r(0.7, 1.1)));
    b.box(0, 0, 0, 1.16, 0.045, 0.245, { r: 0.006 });
    b.pop();
  }
  w.phys.box((PX0 + PX1) / 2, PZ0 + 1.2, 1.16, 2.5, -0.1, 0.067);
  w.phys.box((PX0 + PX1) / 2, (PZ0 + 2.45 + PZ1) / 2 + 0.02, PX1 - PX0 + 0.1, PZ1 - PZ0 - 2.45, -0.1, 0.9, 0, { nocam: true, tag: 'pit' });
  /* walls: block, green up to a line somebody drew with a string, cream above */
  const H = F - 0.03,
    wall = (ax: number, az: number, bx: number, bz: number, cut: [number, number, number, number][] = []) => {
      const L = Math.hypot(bx - ax, bz - az),
        yaw = Math.atan2(-(bz - az), bx - ax);
      b.push().t(ax, 0, az).ry(yaw);
      const part = (u0: number, u1: number, y0: number, y1: number) => {
        for (const [ya, yb, c] of [
          [y0, Math.min(y1, 1.22), '#5f7a66'],
          [Math.max(y0, 1.22), y1, '#d8cdae'],
        ] as [number, number, string][]) {
          if (yb - ya < 0.01) continue;
          b.use(M.wall(), c);
          b.quad([u0, ya, 0], [u1, ya, 0], [u1, yb, 0], [u0, yb, 0], [u0 / 3, ya / 3, u1 / 3, ya / 3, u1 / 3, yb / 3, u0 / 3, yb / 3]);
        }
        b.solid((u0 + u1) / 2, y0, -0.1, u1 - u0, y1 - y0, 0.2);
        /* the joints between the blocks, as shallow dark lines */
        b.use(M.dark(), '#4a4a40');
        for (let y = Math.ceil(y0 / 0.2) * 0.2; y < y1 - 0.02; y += 0.2)
          if (y > y0 + 0.02) b.quad([u0, y - 0.003, 0.0015], [u1, y - 0.003, 0.0015], [u1, y + 0.003, 0.0015], [u0, y + 0.003, 0.0015]);
      };
      let u = 0;
      for (const [c, W, y0, y1] of cut.sort((p, q) => p[0] - q[0])) {
        part(u, c - W / 2, 0, H);
        if (y0 > 0) part(c - W / 2, c + W / 2, 0, y0);
        if (y1 < H) part(c - W / 2, c + W / 2, y1, H);
        b.use(M.paint(), '#e4d8bc');
        /* the reveal */
        const a = c - W / 2,
          e = c + W / 2;
        for (const x of [a, e]) b.box(x, y0, -0.1, 0.03, y1 - y0, 0.22);
        b.box(c, y1 - 0.015, -0.1, W, 0.03, 0.22);
        if (y0 > 0) b.box(c, y0 - 0.02, -0.07, W + 0.1, 0.04, 0.3);
        u = e;
      }
      part(u, L, 0, H);
      b.pop();
    };
  wall(X, Z, -X, Z, [
    [X - 2.6, 3.0, 0, 2.56],
    [X + 0.15, 0.94, 0, 2.08],
    [X + 2.6, 3.0, 0, 2.56],
  ]);
  wall(-X, -Z, X, -Z);
  wall(-X, Z, -X, -Z, [[3.0, 1.1, 1.3, 2.2]]);
  wall(X, -Z, X, Z, [[3.6, 1.4, 1.2, 2.2]]);
  /* two windows that have not been washed since the last truck */
  for (const [x, z, W, y0, y1, yaw] of [
    [-X - 0.12, 1.4, 1.1, 1.3, 2.2, PI / 2],
    [X + 0.12, -0.8, 1.4, 1.2, 2.2, -PI / 2],
  ]) {
    b.push().t(x, 0, z).ry(yaw);
    b.use(M.shine(), out);
    b.pic(0, (y0 + y1) / 2, 0, W, y1 - y0);
    b.use(M.paint(), '#d8ccac');
    b.box(0, (y0 + y1) / 2 - 0.015, 0.03, W, 0.03, 0.03);
    for (const k of [-1, 0, 1]) b.box((k * W) / 4 + (k ? 0 : 0), y0, 0.03, 0.025, y1 - y0, 0.03);
    b.pop();
    w.phys.box(x, z, 0.2, W, y0, y1);
    if (day) w.light(x > 0 ? X - 0.5 : -X + 0.5, 1.8, z, sky, v === 'tue' ? 5 : 7, 5.5, { tag: 'daylight', pri: 0.6 });
  }
  /* the ceiling of the garage is the floor of the loft: joists, one steel beam */
  for (let z = -Z + 0.3; z < Z; z += 0.6) {
    const cut = z > HOLE.z0 - 0.08 && z < HOLE.z1 + 0.08;
    b.use(M.wood(), C('#7a5c3c').multiplyScalar(r.r(0.8, 1.05)));
    for (const [a, c] of cut
      ? [
          [-X, HOLE.x0 - 0.04],
          [HOLE.x1 + 0.04, X],
        ]
      : [[-X, X]])
      b.box((a + c) / 2, F - 0.21, z, c - a, 0.18, 0.05);
  }
  b.use(M.wood(), '#7a5c3c');
  for (const x of [HOLE.x0 - 0.045, HOLE.x1 + 0.045]) b.box(x, F - 0.21, (HOLE.z0 + HOLE.z1) / 2, 0.05, 0.18, HOLE.z1 - HOLE.z0 + 0.6);
  for (const z of [HOLE.z0 - 0.045, HOLE.z1 + 0.045]) b.box((HOLE.x0 + HOLE.x1) / 2, F - 0.21, z, 0.98, 0.18, 0.05);
  b.use(M.steel(), '#6a4a3c');
  b.box(-0.35, F - 0.43, 0, 0.14, 0.02, 2 * Z);
  b.box(-0.35, F - 0.23, 0, 0.14, 0.02, 2 * Z);
  b.box(-0.35, F - 0.43, 0, 0.02, 0.21, 2 * Z);
  // ---------- the loft floor: real boards with real gaps
  const xs: [number, number, number][] = [];
  let x = -X;
  while (x < X - 0.03) {
    const W = Math.min(r.r(0.135, 0.185), X - x),
      g = r() < 0.1 ? r.r(0.018, 0.024) : r.r(0.006, 0.013);
    xs.push([x, x + W - g, g]);
    x += W;
  }
  for (const [a, c] of xs) {
    const inHole = c > HOLE.x0 - 0.005 && a < HOLE.x1 + 0.005,
      runs: [number, number][] = inHole
        ? [
            [-Z, HOLE.z0],
            [HOLE.z1, Z],
          ]
        : [[-Z, Z]];
    for (const [z0, z1] of runs) {
      let z = z0;
      while (z < z1 - 0.01) {
        let e = z + r.r(2.2, 4.4);
        e = -Z + 0.3 + Math.round((e + Z - 0.3) / 0.6) * 0.6;
        if (z1 - e < 1) e = z1;
        const m = (a + c) / 2,
          /* the way from the ladder to the window is worn pale */
          worn = clamp(1 - Math.abs(m - 0.25) / 1.6) * 0.22,
          col = C('#c49a6e').multiplyScalar(r.r(0.74, 1.1) + worn);
        b.use(M.wood(), col);
        b.push()
          .t(m, F - 0.032, (z + e) / 2)
          .ry(-PI / 2);
        const off = r.r(-3, 3);
        b.push().t(-off, r.r(-0.0015, 0.0015), -off * 0.37);
        b.box(off, 0, off * 0.37, e - z - 0.004, 0.032, c - a);
        b.pop();
        b.pop();
        z = e;
      }
    }
  }
  /* nails, two at every joist, worn bright. Merged little squares */
  b.use(M.dark(), '#5a5046');
  for (const [a, c] of xs)
    for (let z = -Z + 0.3; z < Z; z += 0.6) {
      if (c > HOLE.x0 && a < HOLE.x1 && z > HOLE.z0 && z < HOLE.z1) continue;
      if (r() < 0.25) continue;
      for (const X1 of [a + 0.025, c - 0.025])
        b.quad(
          [X1 - 0.004, F + 0.0012, z + 0.004],
          [X1 + 0.004, F + 0.0012, z + 0.004],
          [X1 + 0.004, F + 0.0012, z - 0.004],
          [X1 - 0.004, F + 0.0012, z - 0.004],
        );
    }
  /* what you walk on up there, with the opening left out */
  for (const [x0, z0, x1, z1] of [
    [-X, -Z, HOLE.x0, Z],
    [HOLE.x1, -Z, X, Z],
    [HOLE.x0, -Z, HOLE.x1, HOLE.z0],
    [HOLE.x0, HOLE.z1, HOLE.x1, Z],
  ])
    w.phys.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, F - 0.21, F);
  // ---------- the roof
  const eave = X + 0.5,
    rise = RIDGE - SLOPE * eave;
  for (const s of [1, -1]) {
    b.use(M.plank(), '#a98a66');
    const L = Math.hypot(eave, RIDGE - rise),
      q = (zz: number, k: number): number[] => [s * eave * k, F + RIDGE - (RIDGE - rise) * k, zz];
    /* the inside, facing down */
    const A = q(-Z, 0),
      B = q(Z, 0),
      Cc = q(Z, 1),
      D = q(-Z, 1),
      t = 1 / 2,
      uv = [0, 0, 2 * Z * t, 0, 2 * Z * t, L * t, 0, L * t];
    if (s > 0) b.quad(A, D, Cc, B, [uv[0], uv[1], uv[6], uv[7], uv[4], uv[5], uv[2], uv[3]]);
    else b.quad(B, Cc, D, A, [uv[2], uv[3], uv[4], uv[5], uv[6], uv[7], uv[0], uv[1]]);
    /* the outside: only there to keep the sun out */
    b.use(M.dark(), '#2a2622');
    const h = 0.06,
      o = (p: number[]) => [p[0] + s * 0.03, p[1] + h, p[2]],
      e = (p: number[], dz: number) => [p[0], p[1], p[2] + dz];
    const a = e(o(A), -0.3),
      b1 = e(o(B), 0.3),
      c1 = e(o(Cc), 0.3),
      d = e(o(D), -0.3);
    if (s > 0) b.quad(b1, c1, d, a);
    else b.quad(a, d, c1, b1);
  }
  b.use(M.wood(), '#6b5034');
  for (const z of RAFTERS)
    for (const s of [1, -1]) {
      const zz = clamp(z, -Z + 0.03, Z - 0.03);
      b.push()
        .t(s * 0.01, F + RIDGE, zz)
        .rz(-s * Math.atan(SLOPE));
      const L = Math.hypot(X, SLOPE * X) + 0.02;
      b.col(C('#7a5c3e').multiplyScalar(r.r(0.75, 1.1)));
      b.box((s * L) / 2, -0.13, 0, L, 0.13, 0.05);
      b.pop();
    }
  b.col('#6b5034');
  b.box(0, F + RIDGE - 0.2, 0, 0.05, 0.2, 2 * Z);
  /* the ties between the rafters, every other pair */
  for (const i of [1, 3, 5, 7, 9]) {
    const z = RAFTERS[i],
      y = 2.36,
      hx = (RIDGE - y - 0.06) / SLOPE;
    b.col(C('#806244').multiplyScalar(r.r(0.8, 1.05)));
    b.box(0, F + y, z + (i === 9 ? -0.08 : 0.05), 2 * hx, 0.12, 0.045);
  }
  /* two posts, because of the winter of 1978 */
  for (const s of [1, -1]) {
    b.col('#8d6f49');
    b.box(s * 1.3, F, RAFTERS[3], 0.13, roofAt(1.3) - 0.12, 0.13, { r: 0.008 });
    w.phys.box(s * 1.3, RAFTERS[3], 0.13, 0.13, F, F + 2.7, 0, { nocam: true });
  }
  /* nail holes over the mattress. In the daytime somebody lying there has eleven stars, joined up in chalk. In the night there are none */
  {
    const st: [number, number][] = [[0, 0], [0.19, 0.1], [0.34, 0.04], [0.52, 0.16], [0.47, 0.36], [0.7, 0.42], [0.24, 0.32], [0.08, 0.45], [0.33, 0.55], [0.86, 0.3], [0.62, -0.06]], // prettier-ignore
      on = (x: number, z: number): [number, number, number] => [-(2.62 + z), F + roofAt(2.62 + z) - 0.004, -2.85 + x];
    b.push();
    b.use(M.shine(), day ? lit(sky, 2.6) : lit('#6a7898', 0.25));
    for (const [x, z] of st) {
      const [px, py, pz] = on(x, z);
      b.sphere(px, py, pz, 0.0055, 0.0055, 0.0055, 6, 4);
    }
    b.use(M.paint(), '#cfc6ae');
    for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [6, 7], [6, 8], [5, 9]]) b.bar(...on(...st[i]), ...on(...st[j]), 0.0016, 3); // prettier-ignore
    b.pop();
  }
  /* knee walls and gables */
  b.use(M.board(), '#d8bc94');
  for (const s of [1, -1]) {
    const q = [
      [s * X, F, -s * Z],
      [s * X, F, s * Z],
      [s * X, F + KNEE + 0.02, s * Z],
      [s * X, F + KNEE + 0.02, -s * Z],
    ];
    b.quad(q[0], q[1], q[2], q[3], [0, 0, Z, 0, Z, KNEE / 2, 0, KNEE / 2]);
  }
  const top = (xx: number) => F + roofAt(xx) + 0.03;
  b.col('#d0b48c');
  gable(b, Z, 1, F - 0.03, top, [{ x: ROUND.x, y: F + ROUND.y, r: ROUND.r }]);
  gable(b, -Z, -1, F - 0.03, top, [{ x: HATCH.x, y: F + HATCH.y0, w: HATCH.w, h: HATCH.y1 - HATCH.y0 }]);
  /* the outer skin, so that light only comes in where it should */
  b.use(M.board(), '#8a4a3a');
  gable(b, Z + 0.15, 1, 2.56, (xx) => top(xx) + 0.05, [{ x: ROUND.x, y: F + ROUND.y, r: ROUND.r + 0.02 }]);
  gable(b, Z + 0.17, -1, 2.56, (xx) => top(xx) + 0.05, [{ x: ROUND.x, y: F + ROUND.y, r: ROUND.r }]);
  gable(b, -Z - 0.15, -1, 0, (xx) => top(xx) + 0.05, [{ x: HATCH.x, y: F + HATCH.y0, w: HATCH.w, h: HATCH.y1 - HATCH.y0 }]);
  gable(b, -Z - 0.17, 1, 0, (xx) => top(xx) + 0.05, [{ x: HATCH.x, y: F + HATCH.y0, w: HATCH.w, h: HATCH.y1 - HATCH.y0 }]);
  b.use(M.dark(), '#2a2622');
  for (const s of [1, -1]) b.box(s * (X + 0.2), 0, 0, 0.06, F + KNEE + 0.3, 2 * Z + 0.3);
  // ---------- the round window
  const wx = ROUND.x,
    wy = F + ROUND.y;
  b.use(M.paint(), '#e6d9ba');
  ring(b, wx, wy, Z + 0.03, ROUND.r - 0.012, 0.085, 0.26);
  b.box(wx, wy - ROUND.r, Z + 0.07, 0.035, 2 * ROUND.r, 0.04);
  b.box(wx, wy - 0.0175, Z + 0.07, 2 * ROUND.r, 0.035, 0.04);
  /* the sill: a board on two brackets, for a loon or two elbows */
  b.use(M.wood(), '#a07c52');
  b.box(wx, wy - ROUND.r - 0.1, Z - 0.13, 1.0, 0.035, 0.24, { r: 0.008 });
  for (const s of [1, -1]) b.box(wx + s * 0.36, wy - ROUND.r - 0.26, Z - 0.06, 0.03, 0.16, 0.1);
  b.use(mat(null, { rough: 0.04, metal: 0.1, transparent: true, opacity: 0.14, env: 1.6, key: 'loftpane' }), '#c8d8dc');
  b.cast = false;
  b.push().t(wx, wy, Z + 0.07);
  b.surf(24, 1, (u, k) => [-Math.sin(u * TAU) * ROUND.r * k, Math.cos(u * TAU) * ROUND.r * k, 0]);
  b.pop();
  b.cast = true;
  w.phys.box(0, Z + 0.1, 2 * X, 0.2, F, F + 4);
  w.phys.box(0, -Z - 0.1, 2 * X, 0.2, F, F + 4);
  for (const s of [1, -1]) {
    w.phys.box(s * (X + 0.1), 0, 0.2, 2 * Z, 0, F + 1.2);
    /* the slope, as steps: they stop heads and cameras */
    for (let xx = 0.8; xx < X; xx += 0.4) w.phys.box(s * (xx + 0.2), 0, 0.4, 2 * Z, F + roofAt(xx + 0.2) - 0.13, F + 4.2);
  }
  w.phys.box(0, 0, 1.6, 2 * Z, F + roofAt(0.4) - 0.05, F + 4.2);
  // ---------- the hatch: two leaves that open over the yard, and the beam the hay went up on
  const h = new THREE.Group(),
    leaves: THREE.Object3D[] = [];
  for (const s of [1, -1]) {
    const q = new Builder(),
      W = HATCH.w / 2 - 0.006,
      HH = HATCH.y1 - HATCH.y0 - 0.01;
    q.use(M.board(), '#c8a87e');
    q.box((-s * W) / 2, 0, 0, W, HH, 0.028);
    q.use(M.wood(), '#8a6a46');
    for (const y of [0.1, HH - 0.2]) q.box((-s * W) / 2, y, 0.026, W - 0.03, 0.1, 0.024);
    q.use(M.dark(), '#1e1c1a');
    for (const y of [0.12, HH - 0.18]) q.box(-s * 0.13, y + 0.02, 0.041, 0.24, 0.045, 0.006);
    const g = q.build();
    g.position.set(HATCH.x + (s * HATCH.w) / 2, F + HATCH.y0 + 0.005, -Z - 0.03);
    g.traverse((m: any) => m.isMesh && (m.matrixAutoUpdate = true));
    leaves.push(g);
    h.add(g);
  }
  w.scene.add(h);
  b.use(M.paint(), '#c8b48c');
  for (const s of [1, -1]) b.box(HATCH.x + s * (HATCH.w / 2 + 0.045), F + HATCH.y0 - 0.06, -Z + 0.012, 0.09, HATCH.y1 - HATCH.y0 + 0.12, 0.03);
  for (const y of [HATCH.y0 - 0.09, HATCH.y1]) b.box(HATCH.x, F + y, -Z + 0.014, HATCH.w + 0.2, 0.09, 0.034);
  b.use(M.wood(), '#6b5034');
  b.box(HATCH.x, F + 2.25, -Z - 0.75, 0.12, 0.14, 1.5);
  b.use(M.dark(), '#2a2826');
  b.push()
    .t(HATCH.x, F + 2.12, -Z - 1.25)
    .rz(PI / 2);
  b.cyl(0, -0.03, 0, 0.09, 0.09, 0.06, 16);
  b.pop();
  b.use(mat(null, { rough: 0.95, key: 'twine' }), '#b09a6a');
  b.bar(HATCH.x + 0.08, F + 2.12, -Z - 1.25, HATCH.x + 0.08, 0.6, -Z - 1.25, 0.012, 5);
  const hs = {
    k: 0,
    t: 0,
    p: V(HATCH.x, F + 1.1, -Z + 0.1),
    open(k = 1) {
      this.t = k;
    },
    shut() {
      this.t = 0;
    },
    snap(k: number) {
      this.t = this.k = k;
      turn();
    },
  };
  const turn = () => leaves.forEach((g, i) => (g.rotation.y = (i ? -1 : 1) * hs.k * 1.9));
  w.ups.push((dt) => {
    if (Math.abs(hs.t - hs.k) < 1e-4) return;
    hs.k = lerp(hs.k, hs.t, 1 - Math.exp(-5 * dt));
    if (Math.abs(hs.t - hs.k) < 1e-3) hs.k = hs.t;
    turn();
  });
  // ---------- the front door
  const door = new N.Door(w, -0.15, 0, Z - 0.02, PI, { w: 0.9, h: 2.05, col: '#7a2f28', dir: 1, glass: false });
  /* light in the air */
  const d = V(...(SUN[v] as [number, number, number])).normalize();
  let beam: THREE.Mesh | null = null;
  if (v === 'mon' || v === 'sat' || v === 'night') {
    const len = Math.min(9, ROUND.y / d.y + 0.2);
    beam = cone(v === 'night' ? '#8fb0e8' : v === 'sat' ? '#ffeecc' : '#ffd89a', ROUND.r * 0.98, len, v === 'mon' ? 0.3 : 0.17, ROUND.r * 0.9);
    beam.position.set(wx, wy, Z + 0.02);
    beam.quaternion.setFromUnitVectors(V(0, 1, 0), d);
    w.scene.add(beam);
  }
  const dust = motes(v === 'mon' ? 190 : 110, [6, 2.6, 6], {
    c: v === 'night' ? '#7f98c8' : v === 'tue' ? '#b8c0c0' : '#ffe2b0',
    size: 0.011,
    vel: [0.02, -0.012, 0.014],
    swirl: 0.16,
    add: true,
    op: v === 'mon' ? 0.75 : v === 'night' ? 0.3 : 0.4,
  });
  dust.follow(V(0.6, F + 1.2, 1.4));
  w.scene.add(dust);
  return { door, hatch: hs, beam, dust };
}
void smooth;
void pool;
void glow;
void stick;
