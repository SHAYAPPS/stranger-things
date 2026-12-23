// The field: the ground with its rows of humps, the road above it and the bank below, the fences, forty posts, and what stands about under the screen.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import * as X from '../../kit/ext';
import * as N from '../../kit/int';
import type { World } from '../../core/world';
import { clamp, damp, fbm, lerp, noise2, PI, rng, smooth, TAU, V } from '../../core/util';
import { boardTex, nameTex, platesTex, signAt, signsTex } from './art';
import { FENCE_Z, GAP, ground, HANG, IN, OUT, polar, post, POSTS, ROAD_Z, rowEnd, ROWS, SCREEN, WALL_Z } from './plan';
export const paintM = () => mat(null, { rough: 0.7, key: 'dipaint' }),
  steel = () => mat(null, { rough: 0.5, metal: 0.6, key: 'disteel' }),
  timber = () => mat('plank', { rough: 0.95, bump: 0.6 }),
  boardM = () => mat('board'),
  signs = () => mat(null, { map: signsTex(), rough: 0.8, decal: true, key: 'disigns' });
/** one of the small signs, `w` wide, standing or hanging where the builder is, facing +z */
export const sign = (b: Builder, n: string, x: number, y: number, z: number, w: number) => {
  const s = signAt(n);
  b.use(signs(), '#ffffff');
  b.pic(x, y, z, w, w * s.k, ...s.uv);
};
/** the grass and the two worn tracks behind every row */
export function land(w: World) {
  const b = w.b,
    H = w.phys.height,
    steps = (...q: [number, number, number][]) => {
      const o: number[] = [];
      for (const [a, z, s] of q) {
        const n = Math.max(1, Math.round((z - a) / s));
        for (let i = 0; i < n; i++) o.push(lerp(a, z, i / n));
      }
      o.push(q[q.length - 1][1]);
      return o;
    },
    xs = steps([-66, -42, 3.4], [-42, 42, 1.2], [42, 66, 3.4]),
    zs = steps([-78, -37, 2], [-37, 25, 0.95], [25, 47, 1.6], [47, 60, 1], [60, 72, 3]);
  const G = mat('grass'),
    L = mat('leaves'),
    P = mat('pebbles'),
    c = new THREE.Color(),
    /* dead grass is the palest thing in a field at night, much paler than the summer grass it is painted over: more than white is meant */
    straw = new THREE.Color(2.75, 2.25, 2.6),
    dun = new THREE.Color(2.0, 1.7, 2.1),
    mud = new THREE.Color(1.2, 0.98, 1.1),
    wet = new THREE.Color(0.3, 0.27, 0.22),
    sand = new THREE.Color(0.95, 0.75, 0.42);
  /** 0..1: worn down to the ground by thirty summers of wheels */
  const worn = (x: number, z: number) => {
    const d = Math.hypot(x - SCREEN.x, z - SCREEN.z),
      a = Math.abs(Math.atan2(x - SCREEN.x, SCREEN.z - z));
    let k = 0;
    if (z < 36)
      ROWS.forEach((q, i) => {
        const u = d - q.r - 5.1,
          e = 1 - smooth(rowEnd(i, 0), rowEnd(i, 3), a);
        k = Math.max(k, e * (1 - smooth(0.35, 0.95, Math.abs(Math.abs(u) - 0.78))), e * 0.5 * (1 - smooth(1.4, 2.2, Math.abs(u))));
      });
    /* and the lane along the top and down both sides */
    const top = Math.abs(d - 73.6);
    if (a < 0.44) k = Math.max(k, 0.8 * (1 - smooth(1.2, 2.4, top)));
    for (let i = 0; i < ROWS.length; i++) {
      const e = rowEnd(i, 2.8),
        [px, pz] = polar(ROWS[i].r, e),
        n = i + 1 < ROWS.length ? polar(ROWS[i + 1].r, rowEnd(i + 1, 2.8)) : polar(73.6, 0.44),
        ax = Math.abs(x),
        t = clamp(((ax - px) * (n[0] - px) + (z - pz) * (n[1] - pz)) / ((n[0] - px) ** 2 + (n[1] - pz) ** 2));
      k = Math.max(k, 0.75 * (1 - smooth(1.1, 2.3, Math.hypot(ax - lerp(px, n[0], t), z - lerp(pz, n[1], t)))));
    }
    return k * lerp(0.55, 1, noise2(x * 0.6, z * 0.6));
  };
  w.obj.worn = worn;
  const cast = b.cast;
  b.cast = false;
  for (const [m, on] of [
    [G, (x: number, z: number) => !(Math.abs(x) > 43 || z < -59) && z < 51.5],
    [L, (x: number, z: number) => (Math.abs(x) > 43 || z < -59) && z < 51.5],
    [P, (_x: number, z: number) => z >= 51.5],
  ] as [THREE.Material, (x: number, z: number) => boolean][]) {
    b.use(m);
    const T = 1 / b.g.tile,
      ix = new Map<number, number>();
    const at = (i: number, j: number) => {
      const k = i * 1000 + j,
        o = ix.get(k);
      if (o !== undefined) return o;
      const x = xs[i],
        z = zs[j],
        e = 0.3,
        n = fbm(x * 0.09 + 2, z * 0.09, 3),
        q = m === G ? worn(x, z) : 0;
      if (m === P) c.copy(wet).lerp(sand, 1 - smooth(50, 55.5, z));
      else
        c.copy(straw)
          .lerp(dun, smooth(0.3, 0.7, n))
          .lerp(mud, q * 0.85);
      if (m === L) c.multiplyScalar(0.36);
      c.multiplyScalar(0.82 + 0.36 * noise2(x * 0.45, z * 0.45));
      b.tint.copy(c);
      const v = b.v(x, H(x, z), z, H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e), x * T, z * T);
      ix.set(k, v);
      return v;
    };
    for (let j = 0; j < zs.length - 1; j++)
      for (let i = 0; i < xs.length - 1; i++) {
        if (!on((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) continue;
        const p = at(i, j),
          q = at(i, j + 1),
          r = at(i + 1, j + 1),
          s = at(i + 1, j);
        b.tri(p, q, r);
        b.tri(p, r, s);
      }
  }
  /* ---- the road, and gravel where the cars turn in and out */
  const road = [
    [-66, ROAD_Z],
    [66, ROAD_Z],
  ];
  X.strip(w, road, 6.2, { step: 3, crown: 0.06, m: mat('asphalt', { bump: 0.45 }), y: 0.05 });
  X.dashes(w, road, { col: '#b8933a', len: 2.6, gap: 3.4, w: 0.12, y: 0.13 });
  for (const s of [1, -1])
    X.strip(w, road, 0.1, { m: mat(null, { rough: 0.8, decal: true, key: 'line' }), col: '#b8b2a2', off: s * 2.8, y: 0.08, crown: 0, step: 6 });
  const inX = (IN.x0 + IN.x1) / 2,
    outX = (OUT.x0 + OUT.x1) / 2;
  X.strip(w, [[inX, -50.1], [inX, -44], [inX - 0.6, -36.5]], 4.4, { m: mat('pebbles'), y: 0.05, crown: 0.03, col: '#a89c84', edge: 0.7, step: 1.5 }); // prettier-ignore
  X.strip(w, [[outX, -50.1], [outX, -44], [outX + 0.6, -36.5]], 4, { m: mat('pebbles'), y: 0.05, crown: 0.03, col: '#a89c84', edge: 0.7, step: 1.5 }); // prettier-ignore
  b.cast = cast;
}
/** old boards, none of them quite straight, from a to b along a line. `gone`: how many have blown away */
function fence(w: World, x0: number, x1: number, z: number, h: number, col: string, seed: number, gone = 0.02) {
  const b = w.b,
    r = rng(seed),
    L = x1 - x0,
    n = Math.round(L / 0.2),
    c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) * L) / n,
      y = ground(x, z);
    if (r() < gone) continue;
    b.use(boardM(), c.set(col).multiplyScalar(r.r(0.74, 1.12)).getStyle());
    b.push()
      .t(x, y - 0.05, z)
      .rz(r() < 0.06 ? r.s() * 0.09 : r.s() * 0.012);
    b.box(0, 0, 0, 0.19, h + r.r(-0.05, 0.04), 0.024);
    b.pop();
  }
  const m = Math.max(1, Math.round(L / 2.6));
  b.use(timber(), '#7d7060');
  for (let i = 0; i <= m; i++) {
    const x = x0 + (i * L) / m;
    b.box(x, ground(x, z) - 0.4, 0.075 + z, 0.11, h + 0.42, 0.11);
    if (i < m) {
      const q = x0 + ((i + 1) * L) / m;
      for (const k of [0.35, h - 0.32]) b.bar(x, ground(x, z) + k, z + 0.04, q, ground(q, z) + k, z + 0.04, 0.032, 4);
      w.phys.box((x + q) / 2, z, q - x + 0.1, 0.2, ground((x + q) / 2, z) - 1, ground((x + q) / 2, z) + h);
    }
  }
}
export interface Gate {
  /** 0 shut, 1 as far as it goes */
  k: number;
  set(k: number, quick?: boolean): void;
}
export function fences(w: World): Gate {
  const b = w.b;
  /* ---- along the road, so that nobody sees a picture for nothing */
  fence(w, -40, OUT.x0, WALL_Z, 2.25, '#7f8c74', 3);
  fence(w, OUT.x1, 3.0, WALL_Z, 2.25, '#7f8c74', 5);
  fence(w, 3.0, IN.x0, WALL_Z, 2.25, '#7f8c74', 6, 0);
  fence(w, IN.x1, 40, WALL_Z, 2.25, '#7f8c74', 7);
  /* ---- along the lake, lower, with the gap where he goes through */
  fence(w, -40, GAP.x0, FENCE_Z, 1.45, '#8a8474', 11, 0.05);
  fence(w, GAP.x1, 40, FENCE_Z, 1.45, '#8a8474', 13, 0.05);
  /* ---- wire at the sides */
  for (const s of [1, -1]) {
    b.use(timber(), '#75695a');
    let last: number[] | null = null;
    for (let z = WALL_Z; z <= FENCE_Z + 0.1; z += 3.63) {
      const y = ground(s * 40, z);
      b.use(timber(), '#75695a').cyl(s * 40, y - 0.4, z, 0.06, 0.05, 1.65, 6);
      if (last) {
        b.use(steel(), '#6c665c');
        for (const h of [0.45, 0.8, 1.15]) b.bar(s * 40, last[0] + h, last[1], s * 40, y + h, z, 0.008, 3);
        w.phys.box(s * 40, (z + last[1]) / 2, 0.2, 3.7, Math.min(y, last[0]) - 1, Math.max(y, last[0]) + 2.4);
      }
      last = [y, z];
    }
  }
  /* ---- the knot hole, at two heights, and what he put under it */
  const kx = 22.4,
    ky = ground(kx, WALL_Z);
  b.use(paintM(), '#14120f');
  for (const [dx, h, q] of [
    [0, 1.46, 0.034],
    [0.42, 1.08, 0.026],
  ])
    for (const s of [1, -1]) {
      b.push()
        .t(kx + dx, ky + h, WALL_Z + s * 0.026)
        .rx((s * PI) / 2);
      b.cyl(0, 0, 0, q, q, 0.004, 12);
      b.pop();
    }
  N.crate(b, kx, ground(kx, WALL_Z - 0.4), WALL_Z - 0.42, 0.06, 0.46, 0.3);
  w.phys.box(kx, WALL_Z - 0.42, 0.5, 0.5, ky - 0.5, ky + 0.3);
  b.push()
    .t(kx + 0.18, ky + 1.86, WALL_Z - 0.03)
    .ry(PI);
  sign(b, 'knot', 0, 0, 0, 0.5);
  b.pop();
  /* ---- signs on the boards */
  b.push()
    .t(-13.4, ground(-13.4, FENCE_Z) + 0.98, FENCE_Z - 0.03)
    .ry(PI);
  sign(b, 'fence', 0, 0, 0, 1.3);
  b.pop();
  b.push()
    .t(OUT.x1 + 1.3, ground(OUT.x1 + 1.3, WALL_Z) + 1.5, WALL_Z + 0.03)
    .ry(0);
  sign(b, 'exit', 0, 0, 0, 1.25);
  b.pop();
  /* ---- a pipe gate, hung by the ticket hut */
  const g = new THREE.Group(),
    q = new Builder(),
    W = IN.x1 - IN.x0 - 0.2,
    gy = ground(IN.x1, WALL_Z);
  q.use(steel(), '#8f8c80');
  for (const h of [0.35, 1.18]) q.bar(0, h, 0, -W, h, 0, 0.032, 8);
  for (let i = 0; i <= 4; i++) q.bar((-W * i) / 4, 0.35, 0, (-W * i) / 4, 1.18, 0, 0.026, 6);
  q.bar(0, 1.18, 0, -W * 0.5, 0.35, 0, 0.018, 5);
  q.push()
    .t(-W * 0.5, 0.78, -0.04)
    .ry(PI);
  sign(q, 'closed', 0, 0, 0, 1.1);
  q.pop();
  q.use(steel(), '#5a5850');
  q.tube(
    [
      [-W, 0.8, 0],
      [-W - 0.05, 0.6, 0.02],
      [-W - 0.02, 0.34, 0.04],
      [-W + 0.03, 0.12, 0.03],
    ],
    0.016,
    5,
  );
  q.build(g);
  g.traverse((o: any) => o.isMesh && (o.matrixAutoUpdate = true));
  g.position.set(IN.x1 - 0.1, gy, WALL_Z);
  w.scene.add(g);
  b.use(timber(), '#75695a');
  for (const x of [IN.x0 - 0.02, IN.x1 + 0.02, OUT.x0, OUT.x1]) {
    b.box(x, ground(x, WALL_Z) - 0.4, WALL_Z, 0.2, 2.85, 0.2);
    b.solid(x, ground(x, WALL_Z) - 0.4, WALL_Z, 0.24, 3, 0.24, { nocam: true });
  }
  const col = w.phys.box((IN.x0 + IN.x1) / 2, WALL_Z, W, 0.14, gy - 0.5, gy + 1.25, 0, { nocam: true });
  let a = 1;
  const G: Gate = {
    k: 1,
    set(k, quick) {
      G.k = clamp(k);
      col.off = G.k > 0.25;
      if (quick) a = G.k;
    },
  };
  col.off = true;
  w.ups.push((dt) => {
    a = damp(a, G.k, 2.2, dt);
    g.rotation.y = -1.75 * a;
  });
  /* the way out is shut with a chain, and has been since the first of October */
  b.use(steel(), '#8a867a');
  const oy = ground(OUT.x0, WALL_Z);
  b.tube(
    Array.from({ length: 13 }, (_, i) => [lerp(OUT.x0, OUT.x1, i / 12), oy + 1.0 - 0.34 * Math.sin((i / 12) * PI), WALL_Z]),
    0.02,
    5,
  );
  w.phys.box((OUT.x0 + OUT.x1) / 2, WALL_Z, OUT.x1 - OUT.x0, 0.3, oy - 1, oy + 1.2, 0, { nocam: true });
  return G;
}
/** the sign by the road: his name, and what he has to say this month */
export function bigSign(w: World) {
  const b = w.b,
    x = 4.2,
    z = -50.4,
    y = ground(x, z),
    p = V(x, y, z);
  b.push().t(x, y, z).ry(2.3);
  b.use(steel(), '#5f665e');
  for (const s of [1, -1]) {
    b.box(s * 1.7, -0.5, 0, 0.16, 6.1, 0.16);
    b.solid(s * 1.7, 0, 0, 0.3, 4, 0.3, { nocam: true });
  }
  b.use(paintM(), '#6a241e');
  b.box(0, 4.05, 0, 4.5, 1.36, 0.22, { r: 0.03 });
  b.use(paintM(), '#e4dcc4');
  b.box(0, 1.95, 0, 3.72, 1.8, 0.18, { r: 0.02 });
  for (const s of [1, -1]) {
    b.push().ry(s > 0 ? 0 : PI);
    b.use(mat(null, { map: nameTex(), rough: 0.75, key: 'diname' }), '#ffffff');
    b.pic(0, 4.73, 0.116, 4.3, 1.26);
    if (s > 0) {
      b.use(mat(null, { map: boardTex(), rough: 0.8, key: 'diboard' }), '#ffffff');
      b.pic(0, 2.85, 0.096, 3.56, 1.67);
    } else sign(b, 'night', 0, 2.85, 0.096, 3.5);
    b.pop();
  }
  /* an arrow with bulbs in it that points down the lane */
  b.use(paintM(), '#d8a83a');
  b.push().t(2.35, 3.3, 0).rz(-0.5);
  b.box(0, -0.16, 0, 1.5, 0.32, 0.12, { r: 0.02 });
  b.prism(
    [
      [0.75, -0.38],
      [1.35, 0],
      [0.75, 0.38],
    ],
    -0.06,
    0.06,
  );
  const bulbs: number[][] = [];
  for (let i = 0; i < 7; i++) bulbs.push([-0.62 + i * 0.22, 0, 0.08]);
  bulbs.push([0.86, 0.2, 0.08], [0.86, -0.2, 0.08], [1.06, 0, 0.08]);
  const at = bulbs.map((q) => b.world(q[0], q[1], q[2])).concat(bulbs.map((q) => b.world(q[0], q[1], -q[2])));
  b.pop();
  b.pop();
  /* two letters that did not hold. They lie where they fell, and he has mown round them */
  for (const [i, [dx, dz, ry, rx]] of (
    [
      [1.5, -1.7, 0.7, -1.42],
      [0.5, -2.5, -0.5, -1.5],
    ] as number[][]
  ).entries()) {
    const X_ = x + dx,
      Z_ = z + dz;
    b.push()
      .t(X_, ground(X_, Z_) + 0.05, Z_)
      .ry(ry)
      .rx(rx);
    b.use(paintM(), '#e8e0c8').box(0, -0.21, 0, 0.3, 0.42, 0.012);
    sign(b, i ? 'fall2' : 'fall1', 0, 0, 0.0135, 0.28);
    b.pop();
  }
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), glow('#ffcf80', 3.4), at.length),
    M = new THREE.Matrix4();
  at.forEach((q, i) => m.setMatrixAt(i, M.makeTranslation(q.x, q.y, q.z)));
  w.scene.add(m);
  const l = w.light(p.x + 0.9, y + 3.5, p.z - 1.4, '#ffc878', 16, 9, { tag: 'sign', mesh: m, moths: true });
  l.on = false;
  return { p, light: l };
}
// ---------------------------------------------------------------- forty posts
export interface Field {
  /** take the speaker off its post, or hang it back */
  hide(i: number, gone: boolean): void;
  /** where that speaker is, for a sound or a camera */
  speaker(i: number | string): THREE.Vector3;
  /** the small lamps on the posts: a row, or all of them */
  lamps(row: string | null, on: boolean): void;
}
const up = V(0, 1, 0);
export function posts(w: World): Field {
  const b = w.b,
    n = POSTS.length,
    r = rng(40);
  const mat4 = (p: (typeof POSTS)[number], lean: number, a: number) => {
    /* a post leans, but its speaker is where the plan says it is */
    const q = new THREE.Quaternion().setFromAxisAngle(V(Math.cos(a), 0, Math.sin(a)), lean),
      y = new THREE.Quaternion().setFromAxisAngle(up, p.yaw),
      m = new THREE.Matrix4().makeTranslation(p.p[0], p.p[1] + HANG.h, p.p[2]);
    return m.multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(new THREE.Matrix4().makeRotationFromQuaternion(y));
  };
  const M = POSTS.map((p) => mat4(p, p.id === 'W' ? 0.02 : 0.015 + 0.075 * r() * r(), r() * TAU)),
    h = HANG.h;
  /* ---- pipe, foot, box and band, all in the paint of the level */
  POSTS.forEach((p, i) => {
    const row = ROWS.find((q) => q.l === p.row);
    b.push();
    b.M.copy(M[i]);
    b.use(mat('concrete'), '#a8a294');
    b.cyl(0, -h - 0.25, 0, 0.17, 0.12, 0.31, 9);
    b.use(steel(), '#8e8a7e');
    b.cyl(0, -h, 0, 0.034, 0.034, h + 0.02, 9, { cap: false });
    b.use(paintM(), row ? row.col : '#c8c2ae');
    b.cyl(0, -h + 0.3, 0, 0.038, 0.038, 0.3, 9, { cap: false });
    b.cyl(0, -h + 0.68, 0, 0.038, 0.038, 0.06, 9, { cap: false });
    b.use(steel(), '#a4a094');
    b.box(0, 0.02, 0, 0.15, 0.19, 0.1, { r: 0.018 });
    b.box(0, -0.02, 0.066, 0.08, 0.03, 0.05, { r: 0.008 });
    b.pop();
    const [px, py, pz] = p.p;
    b.solid(px, py - 0.3, pz, 0.12, 1.7, 0.12, { nocam: true });
  });
  /* number plates, on the back of the box, where the cars come from */
  const ids = POSTS.map((p) => p.id).concat(ROWS.map((q) => q.l)),
    plate = (i: number, x: number, y: number, z: number, s: number) =>
      b.pic(x, y, z, s, s, (i % 8) / 8, 1 - (Math.floor(i / 8) + 1) / 8, ((i % 8) + 1) / 8, 1 - Math.floor(i / 8) / 8);
  b.use(mat(null, { map: platesTex(ids), rough: 0.7, decal: true, key: 'diplates' }), '#ffffff');
  POSTS.forEach((p, i) => {
    if (p.id === 'W') return;
    b.push();
    b.M.copy(M[i]);
    b.t(0, 0.115, 0);
    for (const s of [0, PI]) {
      b.push().ry(s);
      plate(i, 0, 0, 0.052, 0.125);
      b.pop();
    }
    b.pop();
  });
  /* ---- at both ends of every row a letter on a tall post, for people who are looking for their children */
  ROWS.forEach((q, i) => {
    for (const s of [1, -1]) {
      const [x, z] = polar(q.r + 0.6, s * rowEnd(i, 1)),
        y = ground(x, z);
      b.push()
        .t(x, y, z)
        .ry(-s * 0.4 + PI)
        .rz(r.s() * 0.05);
      b.use(timber(), '#a89c86').box(0, -0.5, 0, 0.09, 2.75, 0.09);
      b.use(paintM(), q.col).box(0, 1.76, 0, 0.56, 0.56, 0.03, { r: 0.01 });
      b.use(mat(null, { map: platesTex(ids), rough: 0.7, decal: true, key: 'diplates' }), '#ffffff');
      for (const a of [0, PI]) {
        b.push()
          .t(0, a ? 2.04 : 2.04, 0)
          .ry(a);
        plate(POSTS.length + i, 0, 0, a ? 0.018 : 0.048, 0.5);
        b.pop();
      }
      b.solid(0, 0, 0, 0.14, 2, 0.14, { nocam: true });
      b.pop();
    }
  });
  /* ---- the speakers themselves, each of which can be taken away */
  const sp = new Builder();
  sp.t(0, 0, HANG.out);
  sp.use(steel(), '#a9a598');
  sp.box(0, -0.1, 0, 0.17, 0.2, 0.075, { r: 0.022 });
  sp.use(steel(), '#8d897d');
  sp.box(0, 0.09, -0.02, 0.07, 0.045, 0.05, { r: 0.012 });
  sp.use(steel(), '#1b1b19');
  sp.push()
    .t(0, 0.02, 0.0385)
    .rx(PI / 2);
  sp.cyl(0, 0, 0, 0.066, 0.066, 0.003, 18);
  sp.pop();
  sp.use(steel(), '#c4c0b2');
  for (let i = -2; i <= 2; i++) sp.box(0, 0.017 + i * 0.022, 0.04, 2 * Math.sqrt(0.0044 - (i * 0.022) ** 2), 0.007, 0.006);
  sp.use(steel(), '#3a3834');
  sp.push()
    .t(0.045, -0.072, 0.04)
    .rx(PI / 2);
  sp.cyl(0, 0, 0, 0.014, 0.012, 0.02, 10);
  sp.pop();
  const sg = sp.merged(),
    SP = new THREE.InstancedMesh(sg, mat(null, { rough: 0.55, metal: 0.25, key: 'dispeaker' }), n);
  /* ---- and its cable, asleep in the grass */
  const cb = new Builder();
  cb.use(mat(null), '#ffffff');
  const pts: number[][] = [
    [0.03, 0.03, 0.05],
    [0.05, -0.1, 0.075],
    [0.05, -0.55, 0.06],
    [0.07, -0.92, 0.07],
    [0.13, -h + 0.045, 0.13],
  ];
  for (let i = 0; i <= 26; i++) {
    const a = -2.2 + (i / 26) * TAU * 1.55,
      q = 0.2 + 0.055 * Math.sin(i * 0.9) + 0.0035 * i;
    pts.push([0.32 + Math.cos(a) * q, -h + 0.035 + (i > 15 ? 0.026 : 0) + 0.012 * Math.sin(i * 1.7), 0.18 + Math.sin(a) * q]);
  }
  pts.push([0.2, -h + 0.08, 0.3], [0.09, -0.86, 0.25], [0.03, -0.42, HANG.out + 0.03], [0, -0.1, HANG.out]);
  cb.tube(pts, 0.0125, 5, false);
  const CB = new THREE.InstancedMesh(cb.merged(), mat(null, { rough: 0.6, color: '#23211e', side: THREE.DoubleSide, key: 'dicable' }), n);
  const Z = new THREE.Matrix4().makeScale(0, 0, 0),
    flip = POSTS.map(() => new THREE.Matrix4().makeScale(r() < 0.5 ? -1 : 1, 1, 1));
  const put = (i: number, on: boolean) => {
    SP.setMatrixAt(i, on ? M[i] : Z);
    CB.setMatrixAt(i, on ? new THREE.Matrix4().multiplyMatrices(M[i], flip[i]) : Z);
  };
  POSTS.forEach((_, i) => put(i, true));
  for (const m of [SP, CB]) {
    m.castShadow = m === SP;
    m.receiveShadow = true;
    m.frustumCulled = false;
    w.scene.add(m);
  }
  /* ---- a small lamp on every box, so that you can find your car again */
  const LG = new THREE.SphereGeometry(0.03, 8, 6),
    LM = new THREE.InstancedMesh(LG, glow('#ffffff', 1), n),
    off = new THREE.Color('#1a0f0a'),
    on_ = new THREE.Color('#ffa648').multiplyScalar(3);
  LM.frustumCulled = false;
  POSTS.forEach((_, i) => {
    LM.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(M[i], new THREE.Matrix4().makeTranslation(0, 0.215, 0)));
    LM.setColorAt(i, off);
  });
  w.scene.add(LM);
  return {
    hide(i, gone) {
      put(i, !gone);
      SP.instanceMatrix.needsUpdate = CB.instanceMatrix.needsUpdate = true;
    },
    speaker(i) {
      const p = typeof i === 'number' ? POSTS[i] : post(i);
      return V(p.p[0] + Math.sin(p.yaw) * HANG.out, p.p[1] + HANG.h, p.p[2] + Math.cos(p.yaw) * HANG.out);
    },
    lamps(row, on) {
      POSTS.forEach((p, i) => (row === null || p.row === row) && LM.setColorAt(i, on ? on_ : off));
      LM.instanceColor!.needsUpdate = true;
    },
  };
}
// ---------------------------------------------------------------- under the screen
export interface Play {
  /** give a swing a push (0, 1), or the roundabout */
  swing(i: number, k?: number): void;
  spin(k?: number): void;
}
export function playground(w: World): Play {
  const b = w.b,
    pipe = (p: number[], q: number[], c = '#8a8f86', r = 0.032) => b.use(steel(), c).bar(p[0], p[1], p[2], q[0], q[1], q[2], r, 7);
  /* ---- two swings. The third seat has been thrown over the bar so often that he left it there */
  const sx = 6.6,
    sz = 29.4,
    sy = ground(sx, sz),
    top = 2.35;
  b.push().t(sx, sy, sz);
  pipe([-2.1, top, 0], [2.1, top, 0], '#a8482e', 0.04);
  for (const s of [1, -1]) {
    for (const f of [1, -1]) pipe([s * 2.1, top, 0], [s * 2.35, -0.25, f * 1.0], '#a8482e', 0.036);
    pipe([s * 2.2, 1.0, 0.56], [s * 2.2, 1.0, -0.56], '#a8482e', 0.022);
    b.solid(s * 2.25, 0, 0, 0.2, 2, 2, { nocam: true });
  }
  b.use(steel(), '#77746a');
  for (let i = 0; i < 2; i++) {
    const o = 1.2 + i * 0.42,
      p: number[][] = [];
    for (let k = 0; k <= 30; k++) {
      const a = (k / 30) * TAU * 3;
      p.push([o + (k / 30) * 0.12, top + Math.sin(a) * (0.055 + k * 0.0006), Math.cos(a) * (0.055 + k * 0.0006)]);
    }
    p.push([o + 0.14, top - 0.42, 0.05]);
    b.tube(p, 0.009, 4);
  }
  b.use(timber(), '#8a7452');
  b.push()
    .t(1.54, top - 0.46, 0.05)
    .rz(0.34);
  b.box(0, 0, 0, 0.52, 0.03, 0.19, { r: 0.008 });
  b.pop();
  b.pop();
  const seats: { g: THREE.Group; a: number; v: number; k: number }[] = [];
  for (const [i, x] of [-1.35, -0.25].entries()) {
    const g = new THREE.Group(),
      q = new Builder(),
      L = i ? 1.78 : 1.9;
    q.use(steel(), '#77746a');
    for (const s of [1, -1]) {
      q.bar(s * 0.22, 0, 0, s * 0.22, -L, 0, 0.009, 4);
      q.box(s * 0.22, -0.05, 0, 0.04, 0.07, 0.05);
    }
    q.use(timber(), i ? '#94703c' : '#8a7452');
    q.box(0, -L - 0.03, 0, 0.52, 0.03, 0.19, { r: 0.008 });
    q.build(g);
    g.position.set(sx + x, sy + top, sz);
    w.scene.add(g);
    seats.push({ g, a: 0.02, v: 0, k: 9.81 / L });
  }
  /* ---- a slide for people under four feet */
  const lx = -6.4,
    lz = 30.6,
    ly = ground(lx, lz);
  b.push()
    .t(lx, ly, lz)
    .ry(PI + 0.35);
  b.use(steel(), '#b8b6aa');
  b.surf(
    12,
    2,
    (u, v) => {
      const z = lerp(0.2, 2.7, u),
        y = 1.52 * (1 - u) + 0.2 * u - 0.34 * Math.sin(u * PI) * 0.6;
      return [(v - 0.5) * 0.46, y + (v === 0.5 ? 0 : 0.0), z];
    },
    {},
  );
  b.use(steel(), '#3f7a94');
  for (const s of [1, -1]) {
    b.tube(
      Array.from({ length: 13 }, (_, i) => {
        const u = i / 12;
        return [s * 0.25, 1.52 * (1 - u) + 0.2 * u - 0.34 * Math.sin(u * PI) * 0.6 + 0.06, lerp(0.2, 2.7, u)];
      }),
      0.03,
      6,
    );
    b.bar(s * 0.25, 1.5, 0.15, s * 0.3, -0.2, -0.75, 0.026, 6);
    b.bar(s * 0.25, 1.5, 0.15, s * 0.25, 2.05, 0.0, 0.022, 6);
    b.bar(s * 0.25, 1.52, 0.2, s * 0.27, -0.2, 0.35, 0.026, 6);
    b.bar(s * 0.25, 0.26, 2.6, s * 0.25, -0.2, 2.6, 0.026, 6);
  }
  for (let i = 0; i < 5; i++) b.bar(-0.28, 0.24 + i * 0.29, -0.6 + i * 0.16, 0.28, 0.24 + i * 0.29, -0.6 + i * 0.16, 0.02, 6);
  b.solid(0, 0, 1.0, 0.6, 1.6, 3.4, { nocam: true });
  b.pop();
  /* ---- the roundabout, which says one word, over and over */
  const rx = 0.4,
    rz = 32.4,
    ry = ground(rx, rz),
    R = new THREE.Group(),
    q = new Builder();
  const cols = ['#b8402e', '#d0aa3a', '#3f7a94', '#4f8a58', '#b8402e', '#d0aa3a', '#3f7a94', '#4f8a58'];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    q.use(paintM(), cols[i]);
    const c = (k: number, d: number): [number, number, number] => [Math.cos(a + k) * d, 0.42, Math.sin(a + k) * d];
    q.quad(c(TAU / 16, 1.35), c(-TAU / 16, 1.35), c(-TAU / 16, 0.06), c(TAU / 16, 0.06));
    if (i % 2 === 0) {
      q.use(steel(), '#a8a69a');
      q.tube(
        [
          [Math.cos(a) * 1.22, 0.42, Math.sin(a) * 1.22],
          [Math.cos(a) * 1.22, 1.08, Math.sin(a) * 1.22],
          [Math.cos(a) * 1.05, 1.18, Math.sin(a) * 1.05],
          [Math.cos(a) * 0.3, 1.18, Math.sin(a) * 0.3],
          [0, 1.05, 0],
        ],
        0.02,
        6,
      );
    }
  }
  q.use(steel(), '#5a5a52');
  q.cyl(0, 0.36, 0, 1.36, 1.36, 0.055, 24, { cap: false });
  q.cyl(0, 0.42, 0, 0.05, 0.05, 0.68, 10);
  q.build(R);
  R.position.set(rx, ry, rz);
  w.scene.add(R);
  b.use(steel(), '#4a4a44').cyl(rx, ry - 0.2, rz, 0.13, 0.1, 0.58, 10);
  w.phys.cyl(rx, rz, 1.3, ry - 1, ry + 1.2, { nocam: true });
  /* bare earth where feet have been */
  /* ---- a car for people who have no car */
  const cz = 17.0,
    cx = -1.55,
    cy = ground(cx, cz + 0.2);
  b.push()
    .t(cx, cy + 0.02, cz)
    .rx(-0.05);
  const side = (s: number) => {
    b.push().t(s * 0.84, 0, 0);
    b.use(paintM(), '#b8402e');
    b.push().ry(PI / 2);
    b.prism(
      [
        [-1.78, 0.22],
        [1.85, 0.22],
        [1.9, 0.62],
        [1.72, 0.86],
        [0.55, 0.92],
        [0.5, 0.95],
        [-0.8, 0.95],
        [-0.92, 0.9],
        [-1.72, 0.84],
        [-1.86, 0.6],
      ].map(([u, v]) => [-u, v]),
      -0.012,
      0.012,
    );
    b.pop();
    /* wheels, painted by somebody who was in a hurry */
    for (const z of [1.15, -1.15])
      for (const [q_, c, o] of [
        [0.33, '#1f1e1c', 0.016],
        [0.21, '#e6e0cc', 0.02],
        [0.14, '#1f1e1c', 0.024],
        [0.075, '#c8c2ae', 0.028],
      ] as [number, string, number][]) {
        b.push()
          .t(s * o, 0.33, z)
          .rz((-s * PI) / 2);
        b.use(paintM(), c).cyl(0, 0, 0, q_, q_, 0.003, 20);
        b.pop();
      }
    b.push()
      .t(s * 0.017, 0.68, -0.05)
      .ry((s * PI) / 2);
    sign(b, 'walk', 0, 0, 0, 1.5);
    b.pop();
    b.pop();
  };
  side(1);
  side(-1);
  b.use(timber(), '#8c7a5e');
  b.box(0, 0.16, 0, 1.6, 0.05, 3.5);
  b.use(paintM(), '#b8402e');
  b.push().t(0, 0.86, 1.18).rx(-0.05);
  b.box(0, 0, 0, 1.68, 0.03, 1.3);
  b.pop();
  b.box(0, 0.22, 1.84, 1.68, 0.62, 0.03);
  b.box(0, 0.22, -1.8, 1.68, 0.6, 0.03);
  /* pie tins for headlamps, a broom handle for a bumper */
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.56, 0.6, 1.86)
      .rx(PI / 2);
    b.use(steel(), '#d8d6ca').cyl(0, 0, 0, 0.1, 0.13, 0.03, 16);
    b.pop();
  }
  b.use(steel(), '#c8c4b4').bar(-0.82, 0.34, 1.92, 0.82, 0.34, 1.92, 0.035, 8);
  b.use(steel(), '#c8c4b4').bar(-0.82, 0.34, -1.88, 0.82, 0.34, -1.88, 0.035, 8);
  b.push().t(0, 0.52, -1.82).ry(PI);
  sign(b, 'feet', 0, 0, 0, 0.42);
  b.pop();
  /* two benches with backs, a wheel out of a real car, a mirror to look at who is behind you */
  for (const z of [0.05, -1.05]) {
    b.use(mat('fabric', { rough: 1 }), '#6a3a34');
    b.box(0, 0.42, z, 1.5, 0.11, 0.46, { r: 0.04 });
    b.push()
      .t(0, 0.5, z - 0.24)
      .rx(-0.16);
    b.box(0, 0, 0, 1.5, 0.46, 0.09, { r: 0.035 });
    b.pop();
    b.use(timber(), '#7d6c52').box(0, 0.2, z, 1.4, 0.23, 0.4);
  }
  b.push().t(0.38, 0.93, 0.5).rx(-1.0);
  b.use(paintM(), '#23211e');
  b.tube(
    Array.from({ length: 25 }, (_, i) => [Math.cos((i / 24) * TAU) * 0.19, 0, Math.sin((i / 24) * TAU) * 0.19]),
    0.014,
    6,
    false,
  );
  b.bar(-0.18, 0, 0, 0.18, 0, 0, 0.012, 5);
  b.bar(0, 0, 0, 0, -0.35, 0, 0.018, 6);
  b.pop();
  b.use(steel(), '#a8a69a').bar(0, 0.92, 0.62, 0, 1.32, 0.6, 0.01, 5);
  b.use(steel(), '#d0d6d6').box(0, 1.28, 0.585, 0.24, 0.075, 0.02, { r: 0.008 });
  b.solid(0.84, 0, 0, 0.1, 0.96, 3.6, { nocam: true });
  b.solid(-0.84, 0, -1.2, 0.1, 0.96, 1.3, { nocam: true });
  b.solid(-0.84, 0, 1.25, 0.1, 0.96, 1.2, { nocam: true });
  b.solid(0, 0, 1.2, 1.7, 0.92, 1.3, { nocam: true });
  b.solid(0, 0, -1.8, 1.7, 0.9, 0.1, { nocam: true });
  b.solid(0, 0, -1.2, 1.5, 0.95, 0.7, { nocam: true });
  b.pop();
  /* ---- the sign about the swings */
  const tx = 9.9,
    tz = 27.2,
    ty = ground(tx, tz);
  b.push()
    .t(tx, ty, tz)
    .ry(PI + 0.2);
  b.use(timber(), '#8a7c66').box(0, -0.4, -0.05, 0.09, 1.75, 0.07);
  sign(b, 'swings', 0, 1.02, 0, 0.92);
  b.use(timber(), '#6a6052').box(0, 0.74, -0.02, 0.96, 0.56, 0.02);
  b.solid(0, 0, 0, 0.2, 1.4, 0.2, { nocam: true });
  b.pop();
  let sv = 0,
    sa = 0.4;
  w.ups.push((dt, t) => {
    dt = Math.min(dt, 0.05);
    seats.forEach((s, i) => {
      const push = 0.16 * (Math.sin(t * 0.43 + i * 2) + Math.sin(t * 0.17 + i)) * smooth(0.2, 1, noise2(t * 0.11 + i * 9, 3));
      s.v += (-s.k * Math.sin(s.a) + push * 0.6 - s.v * 0.12) * dt;
      s.a += s.v * dt;
      s.g.rotation.x = s.a;
    });
    sv = damp(sv, 0.03 * Math.sin(t * 0.21), 0.35, dt);
    sa += sv * dt;
    R.rotation.y = sa;
  });
  return { swing: (i, k = 1) => void (seats[i].v += 1.5 * k), spin: (k = 1) => void (sv += 2.6 * k) };
}
/** his own place: the front seat of a wagon, bolted to two sleepers, with its back to every picture he ever showed */
export function wallysSeat(w: World) {
  const b = w.b,
    x = -21.9,
    z = 45.6,
    y = ground(x, z);
  b.push().t(x, y, z).ry(0.06);
  b.use(timber(), '#6a5e4e');
  for (const s of [1, -1]) b.box(s * 0.5, -0.1, 0, 0.2, 0.26, 0.9);
  b.use(mat('fabric', { rough: 0.7, bump: 0.5 }), '#6f3430');
  b.box(0, 0.16, 0.04, 1.42, 0.2, 0.56, { r: 0.07 });
  b.push().t(0, 0.32, -0.26).rx(-0.2);
  b.box(0, 0, 0, 1.42, 0.56, 0.14, { r: 0.06 });
  b.pop();
  /* where he sits, and where nobody does */
  b.use(mat('fabric', { rough: 0.9, bump: 0.5 }), '#55413a');
  b.box(0.36, 0.352, 0.04, 0.44, 0.014, 0.42, { r: 0.006 });
  b.use(steel(), '#b0ac9e');
  b.cyl(-0.86, 0, 0.2, 0.075, 0.075, 0.17, 14);
  b.solid(0, 0, 0, 1.4, 0.36, 0.6, { nocam: true });
  b.solid(0, 0.36, -0.3, 1.4, 0.5, 0.14, { nocam: true });
  b.pop();
  w.mark('wally.seat', x + 0.3, z + 0.95, 0).mark('wally.seat.seat', x + 0.34, z + 0.04, 0.06, y + 0.37);
}
