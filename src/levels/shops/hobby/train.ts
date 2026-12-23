// The train that runs round the shop under the ceiling: a shelf with a track on it, a hill in the corner, an engine, a tender,
// five ore cars and a caboose that comes loose if the lever is pushed as far as it goes. `route(s)` is where the track is at s metres.
import * as THREE from 'three';
import type { World } from '../../../core/world';
import { Builder } from '../../../gfx/builder';
import { A } from '../../../core/audio';
import { clamp, damp, fbm, noise2, PI, rng, TAU, V } from '../../../core/util';
import { M, part, snd, tick, type Sheet } from '../common-b';
import type { Shop } from '../shell';
const X = 3.74,
  Z0 = -0.44,
  Z1 = -8.46,
  R = 0.6,
  Q = (R * PI) / 2,
  AA = 2 * (X - R),
  BB = Z0 - Z1 - 2 * R;
/** top of the shelf */
export const RAIL = 2.26;
/** once round, in metres */
export const LENGTH = 2 * AA + 2 * BB + 4 * Q;
/** where the track is: the front of the shop from left to right, down the right wall, back along the back wall, up the left one */
export function route(s: number, out = { x: 0, z: 0, yaw: 0 }) {
  s = ((s % LENGTH) + LENGTH) % LENGTH;
  const arc = (cx: number, cz: number, a0: number, d: number) => {
    const a = a0 + (d / Q) * (PI / 2);
    out.x = cx + Math.sin(a) * R;
    out.z = cz + Math.cos(a) * R;
    out.yaw = a + PI / 2;
  };
  const line = (x: number, z: number, yaw: number, d: number) => {
    out.x = x + Math.sin(yaw) * d;
    out.z = z + Math.cos(yaw) * d;
    out.yaw = yaw;
  };
  if (s < AA) line(-X + R, Z0, PI / 2, s);
  else if ((s -= AA) < Q) arc(X - R, Z0 - R, 0, s);
  else if ((s -= Q) < BB) line(X, Z0 - R, PI, s);
  else if ((s -= BB) < Q) arc(X - R, Z1 + R, PI / 2, s);
  else if ((s -= Q) < AA) line(X - R, Z1, -PI / 2, s);
  else if ((s -= AA) < Q) arc(-X + R, Z1 + R, PI, s);
  else if ((s -= Q) < BB) line(-X, Z1 + R, 0, s);
  else arc(-X + R, Z0 - R, -PI / 2, s - BB);
  return out;
}
/** the shelf, the rails, the brackets, the bridge over the window, the hill. All of it stands still */
export function track(b: Builder, P: Sheet, H: number) {
  const N = 112,
    o = { x: 0, z: 0, yaw: 0 },
    side = (u: number, d: number, y: number): number[] => {
      route(u * LENGTH, o);
      return [o.x + Math.cos(o.yaw) * d, y, o.z - Math.sin(o.yaw) * d];
    };
  const strip = (d0: number, y0: number, d1: number, y1: number) => b.surf(N, 1, (u, v) => side(u, d0 + (d1 - d0) * v, y0 + (y1 - y0) * v));
  b.use(M.wood(), '#c8924e');
  strip(-0.1, RAIL, 0.1, RAIL);
  strip(0.1, RAIL - 0.022, -0.1, RAIL - 0.022);
  strip(0.1, RAIL, 0.1, RAIL - 0.022);
  strip(-0.1, RAIL - 0.022, -0.1, RAIL);
  b.use(M.chrome(), '#a8aca8');
  for (const d of [-0.026, 0.026]) {
    strip(d - 0.0035, RAIL + 0.008, d + 0.0035, RAIL + 0.008);
    strip(d + 0.0035, RAIL + 0.008, d + 0.0035, RAIL);
    strip(d - 0.0035, RAIL, d - 0.0035, RAIL + 0.008);
  }
  /* brackets on three walls */
  b.use(M.wood(), '#9a6636');
  for (let i = 0; i < 24; i++) {
    route(((i + 0.5) / 24) * LENGTH, o);
    if (o.z > -0.7) continue;
    if (Math.abs(o.x) > X - 0.05 || o.z < Z1 + 0.05) {
      b.push()
        .t(o.x, RAIL - 0.022, o.z)
        .ry(o.yaw);
      b.prism(
        [
          [-0.24, -0.2],
          [-0.2, -0.2],
          [0.08, -0.018],
          [0.08, 0],
          [-0.24, 0],
        ],
        -0.011,
        0.011,
      );
      b.pop();
    }
  }
  /* over the window there is no wall: it is a bridge */
  b.use(M.wood(), '#8a5a30');
  const n = 11,
    dx = (AA - 0.3) / n;
  for (const z of [Z0 - 0.085, Z0 + 0.085]) {
    b.box(0, RAIL - 0.13, z, AA - 0.26, 0.012, 0.012);
    for (let i = 0; i <= n; i++) {
      const x = -AA / 2 + 0.15 + i * dx;
      b.box(x, RAIL - 0.13, z, 0.012, 0.11, 0.012);
      if (i < n) {
        b.bar(x, RAIL - 0.122, z, x + dx, RAIL - 0.026, z, 0.0045, 4);
        b.bar(x + dx, RAIL - 0.122, z, x, RAIL - 0.026, z, 0.0045, 4);
      }
    }
  }
  b.use(M.dark(), '#1c1a18');
  for (const x of [-2.4, -0.8, 0.8, 2.4]) for (const z of [Z0 - 0.085, Z0 + 0.085]) b.bar(x, RAIL, z, x, H, z, 0.003, 4);
  /* the hill */
  const cx = -3.2,
    cz = -7.92,
    h = (u: number, v: number, k = 1): number[] => {
      const a = u * TAU,
        p = v * (PI / 2),
        n2 = 1 + 0.34 * (fbm(Math.cos(a) * 1.6 + 7, Math.sin(a) * 1.6 + v * 2.4, 3) - 0.5),
        r = Math.pow(Math.cos(p), 0.72) * n2 * k;
      return [
        clamp(cx + Math.sin(a) * r * 0.98, -4.01, 9),
        RAIL - 0.02 + Math.sin(p) * 0.56 * k + 0.03 * noise2(a * 2, v * 7),
        clamp(cz + Math.cos(a) * r * 0.92, -8.72, 9),
      ];
    };
  b.use(M.wood(), '#c8924e');
  b.box(cx + 0.02, RAIL - 0.05, cz + 0.02, 1.62, 0.028, 1.6);
  b.use(M.cloth(), '#6a7a42');
  b.surf(34, 12, (u, v) => h(u, v), { closed: true, shade: (u, v) => 0.62 + 0.5 * v + 0.35 * (noise2(u * 26, v * 14) - 0.4) });
  b.use(M.matte(), '#f0f2ee');
  b.surf(30, 6, (u, v) => h(u, 0.56 + 0.1 * noise2(u * 14, 3) + v * (0.44 - 0.1 * noise2(u * 14, 3)), 1.022), { closed: true });
  /* trees: twigs in green paint */
  const r = rng(31);
  for (let i = 0; i < 26; i++) {
    const p = h(r(), r.r(0.06, 0.5));
    if (p[0] < -3.98 || p[2] < -8.68) continue;
    b.use(M.matte(), r.pick(['#2f4a2c', '#3a5a34', '#28402c']));
    b.cyl(p[0], p[1] - 0.01, p[2], 0.026, 0.0, r.r(0.07, 0.12), 6);
  }
  /* and a smaller one along the back wall, for no other reason than that he likes to see it come out */
  const back = AA + Q + BB + Q,
    x0 = 0.64,
    x1 = 1.96;
  b.use(M.wood(), '#c8924e');
  b.box((x0 + x1) / 2, RAIL - 0.05, Z1 - 0.015, x1 - x0 + 0.1, 0.028, 0.47);
  b.use(M.cloth(), '#6a7a42');
  b.surf(
    26,
    9,
    (u, v) => {
      const e = Math.pow(Math.sin(clamp(0.1 + u * 0.8, 0, 1) * PI), 0.5),
        a = v * PI,
        n2 = 1 + 0.3 * (noise2(u * 7 + 3, v * 3) - 0.5);
      return [x0 + u * (x1 - x0), RAIL - 0.02 + Math.sin(a) * (0.15 + 0.1 * e) * n2, clamp(Z1 + Math.cos(a) * (0.115 + 0.07 * e) * n2, -8.72, 9)];
    },
    { shade: (u, v) => 0.66 + 0.4 * Math.sin(v * PI) + 0.35 * (noise2(u * 22, v * 9) - 0.4) },
  );
  for (let i = 0; i < 9; i++) {
    b.use(M.matte(), r.pick(['#2f4a2c', '#3a5a34', '#28402c']));
    b.cyl(x0 + 0.14 + i * 0.125 + r.r(-0.03, 0.03), RAIL + 0.13 + r.r(-0.01, 0.03), Z1 + r.r(0.0, 0.09), 0.024, 0.0, r.r(0.07, 0.11), 6);
  }
  /* where it goes in and where it comes out */
  for (const [s, turn, wall] of [
    [back + AA - 0.78, 0, 0],
    [2 * AA + 3 * Q + BB + 0.74, PI, 0],
    [back + X - R - x1, 0, 1],
    [back + X - R - x0, PI, 1],
  ]) {
    route(s, o);
    b.push()
      .t(o.x, RAIL, o.z)
      .ry(o.yaw + PI + turn);
    b.use(M.matte(), '#a09884');
    if (wall) b.box(0, -0.02, -0.022, 0.27, 0.185, 0.02, { r: 0.004 });
    b.use(M.matte(), '#8a8478');
    for (const d of [-1, 1]) b.box(d * 0.066, 0, 0, 0.026, 0.1, 0.05);
    b.box(0, 0.1, 0, 0.18, 0.03, 0.05);
    b.use(M.dark(), '#0a0908');
    b.pic(0, 0.05, 0.004, 0.108, 0.1);
    b.pop();
  }
  b.push()
    .t(-2.42, RAIL - 0.1, -8.05)
    .ry(PI / 2);
  P.pic(b, 'grade', 0, 0, 0.012, 0.24);
  b.pop();
  P.pic(b, 'mice', 0.86, RAIL - 0.038, Z1 + 0.2225, 0.27);
}
export interface Train {
  /** the lever: 0 stands still, 3 is too much */
  notch: number;
  set(n: number, hush?: boolean): void;
  /** how well it runs at all: 1 as it should, 0.3 as it did that week */
  k: number;
  /** where the engine is */
  p: THREE.Vector3;
  /** the lever */
  at: THREE.Vector3;
  whistle(): void;
  /** lay something on the second ore car: it goes round with it */
  load(o: THREE.Object3D | null): void;
  /** where the load lies, in the shop */
  bed(out: THREE.Vector3): number;
  /** has the caboose come off? */
  loose: boolean;
}
export function train(w: World, S: Shop, P: Sheet, L: THREE.Object3D, lever: [number, number, number, number]): Train {
  const T = { notch: 1, k: 1, p: V(), at: V(), loose: false } as Train;
  const wheel = (b: Builder, z: number, r: number) => {
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.026, r + 0.008, z)
        .rz(PI / 2);
      b.cyl(0, -0.003, 0, r, r, 0.006, 10);
      b.pop();
    }
  };
  const loco = part(L, 0, 0, 0, (b) => {
    b.use(M.dark(), '#1a1a1c');
    b.box(0, 0.026, -0.006, 0.05, 0.012, 0.23);
    b.push()
      .t(0, 0.064, -0.02)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.0255, 0.0255, 0.13, 14);
    b.cyl(0, 0.13, 0, 0.0275, 0.0265, 0.008, 14);
    b.pop();
    b.cyl(0, 0.086, 0.09, 0.0075, 0.0105, 0.036, 10);
    b.sphere(0, 0.09, 0.04, 0.0105, 0.012, 0.0105, 10, 7);
    b.box(0, 0.036, -0.07, 0.054, 0.062, 0.05);
    b.box(0, 0.098, -0.072, 0.062, 0.005, 0.066);
    b.col('#0c0c0e');
    for (const s of [1, -1]) b.box(s * 0.0275, 0.068, -0.068, 0.001, 0.02, 0.024);
    b.col('#b5261c');
    b.box(0, 0.024, 0.112, 0.052, 0.008, 0.006);
    for (const z of [0.012, -0.024, -0.06]) wheel(b, z, 0.0165);
    b.col('#2a2a2c');
    for (const z of [0.058, 0.084]) wheel(b, z, 0.009);
    b.col('#d8b050');
    b.sphere(0, 0.097, 0.066, 0.005, 0.006, 0.005, 8, 6);
    b.cyl(0, 0.0905, 0.012, 0.004, 0.003, 0.012, 6);
    b.box(0, 0.095, 0.112, 0.012, 0.012, 0.01);
    /* the plow in front */
    b.col('#8a2a22');
    b.push()
      .t(0, 0.004, 0.113)
      .ry(-PI / 2);
    b.prism(
      [
        [0, 0],
        [0.022, 0],
        [0, 0.022],
      ],
      -0.022,
      0.022,
    );
    b.pop();
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.0278, 0.05, -0.068)
        .ry((s * PI) / 2);
      P.pic(b, 'engine', 0, 0, 0, 0.044);
      b.pop();
    }
  });
  const tender = part(L, 0, 0, 0, (b) => {
    b.use(M.dark(), '#1a1a1c');
    b.box(0, 0.024, 0, 0.05, 0.05, 0.09);
    b.col('#101010');
    for (let i = 0; i < 9; i++) b.sphere(((i % 3) - 1) * 0.013, 0.076, -0.024 + ((i / 3) | 0) * 0.022, 0.011, 0.008, 0.012, 6, 5);
    b.col('#2a2a2c');
    for (const z of [0.028, 0.008, -0.028]) wheel(b, z, 0.0095);
    b.col('#d8b050');
    for (const s of [1, -1]) b.box(s * 0.0255, 0.068, 0, 0.001, 0.003, 0.088);
  });
  const caboose = part(L, 0, 0, 0, (b) => {
    b.use(M.dark(), '#b5261c');
    b.box(0, 0.026, 0, 0.05, 0.05, 0.09);
    b.box(0, 0.078, -0.006, 0.034, 0.022, 0.03);
    b.col('#2a2422');
    b.box(0, 0.076, 0, 0.056, 0.004, 0.114);
    b.box(0, 0.1, -0.006, 0.042, 0.004, 0.038);
    b.box(0, 0.022, 0, 0.05, 0.005, 0.12);
    for (const z of [0.034, -0.034]) wheel(b, z, 0.0095);
    b.cyl(0.012, 0.08, 0.03, 0.0035, 0.0035, 0.024, 6);
    b.col('#f0dca0');
    for (const s of [1, -1]) for (const z of [0.022, -0.022]) b.box(s * 0.0252, 0.046, z, 0.001, 0.014, 0.014);
  });
  const c = new Builder(null);
  c.use(M.dark(), '#8a3a26');
  c.push().ry(-PI / 2);
  c.prism(
    [
      [-0.05, 0.03],
      [-0.024, 0.014],
      [0.024, 0.014],
      [0.05, 0.03],
      [0.058, 0.066],
      [-0.058, 0.066],
    ],
    -0.024,
    0.024,
  );
  c.pop();
  c.col('#5a2418');
  for (const s of [1, -1]) {
    c.box(s * 0.0255, 0.062, 0, 0.004, 0.006, 0.12);
    for (let i = 0; i < 4; i++) c.box(s * 0.0252, 0.032, -0.036 + i * 0.024, 0.002, 0.032, 0.004);
  }
  c.col('#6a3422');
  c.surf(6, 6, (u, v) => [-0.023 + u * 0.046, 0.064 + 0.016 * Math.sin(u * PI) * Math.sin(v * PI) + 0.004 * noise2(u * 9, v * 9), 0.054 - v * 0.108]);
  c.col('#2a2422');
  for (const z of [0.036, -0.036]) wheel(c, z, 0.0095);
  const NC = 5,
    ore = new THREE.InstancedMesh(c.merged(), M.dark(), NC);
  ore.frustumCulled = false;
  ore.receiveShadow = true;
  L.add(ore);
  /* the lever: a black box with too much brass on it */
  const [lx, ly, lz, lyaw] = lever;
  part(
    L,
    lx,
    ly,
    lz,
    (b) => {
      b.use(M.dark(), '#1c1c1e');
      b.box(0, 0, 0, 0.26, 0.09, 0.2, { r: 0.008 });
      b.push().t(0, 0.045, 0.1005);
      P.pic(b, 'throttle', 0, 0, 0.001, 0.2);
      b.pop();
      b.use(M.chrome(), '#d8b060');
      b.surf(14, 1, (u, v) => {
        const a = -0.75 + u * 1.5;
        return [Math.sin(a) * (0.075 + v * 0.018), 0.09 + Math.cos(a) * 0.012, -0.03 - Math.cos(a) * 0.03 - v * 0.016];
      });
      b.cyl(0.095, 0.09, 0.07, 0.008, 0.008, 0.016, 8);
      b.use(M.shiny(), '#c8281e');
      b.sphere(0.095, 0.11, 0.07, 0.009, 0.007, 0.009, 8, 6);
    },
    lyaw,
  );
  const arm = new THREE.Group();
  arm.position.set(lx, ly + 0.09, lz);
  arm.rotation.y = lyaw;
  L.add(arm);
  const stick = part(arm, 0, 0, 0, (b) => {
    b.use(M.chrome(), '#c8ccca');
    b.bar(0, 0, 0, 0, 0.1, 0, 0.006, 8);
    b.use(M.shiny(), '#1c1a1a');
    b.sphere(0, 0.115, 0, 0.018, 0.02, 0.018, 12, 8);
  });
  const SP = [0, 0.42, 0.8, 1.35],
    GAP = 0.133,
    o = { x: 0, z: 0, yaw: 0 },
    m = new THREE.Matrix4(),
    qt = new THREE.Quaternion(),
    up = V(0, 1, 0),
    one = V(1, 1, 1),
    pos = V();
  let s = 3.1,
    v = 0.42,
    a = 0,
    hot = 0,
    tail = s - 0.13 - GAP * (NC + 1) - 0.01,
    tv = 0,
    ahead = false,
    click = 0,
    held: THREE.Object3D | null = null;
  T.at.copy(L.localToWorld(V(lx, ly + 0.12, lz)));
  T.set = (n, hush) => {
    if (n !== T.notch && !hush) snd('flip', T.at, 0.25, 1.7);
    T.notch = clamp(Math.round(n), 0, 3);
  };
  T.whistle = () => snd('choo', T.p, 0.8);
  T.load = (x) => {
    held?.removeFromParent();
    held = x;
    if (x) L.add(x);
  };
  T.bed = (out) => {
    route(s - 0.13 - GAP * 2, o);
    out.set(o.x, RAIL + 0.088, o.z);
    return o.yaw;
  };
  const put = (g: THREE.Object3D, d: number, jig = 0) => {
    route(d, o);
    g.position.set(o.x, RAIL + 0.004 + jig, o.z);
    g.rotation.y = o.yaw;
    g.updateMatrix();
  };
  for (const g of [loco, tender, caboose]) g.traverse((q) => (q.matrixAutoUpdate = true));
  const draw = () => {
    const j = (k: number) => 0.0008 * noise2(s * 9 + k * 3, k) * (v > 0.02 ? 1 : 0);
    put(loco, s, j(0));
    put(tender, s - 0.17, j(1));
    for (let i = 0; i < NC; i++) {
      route(s - 0.15 - GAP * (i + 1), o);
      m.compose(pos.set(o.x, RAIL + 0.004 + j(i + 2), o.z), qt.setFromAxisAngle(up, o.yaw), one);
      ore.setMatrixAt(i, m);
    }
    ore.instanceMatrix.needsUpdate = true;
    put(caboose, tail, j(9));
    if (held) {
      const y = T.bed(held.position);
      held.rotation.set(0, y + 0.35, 0);
    }
  };
  draw();
  tick(w, S, (dt, t) => {
    const want = SP[T.notch] * T.k * (T.k < 0.6 ? 0.75 + 0.5 * Math.max(0, Math.sin(t * 1.7) * Math.sin(t * 0.61)) : 1);
    v = damp(v, want, 1.6, dt);
    if (v < 0.004) v = 0;
    s += v * dt;
    if (s > LENGTH) {
      s -= LENGTH;
      tail -= LENGTH;
    }
    /* as far as it goes: the last car thinks otherwise */
    hot = T.notch === 3 ? hot + v * dt : 0;
    if (hot > 5 && !T.loose && !ahead) {
      T.loose = true;
      tv = v * 0.9;
      snd('snip', L.localToWorld(pos.copy(caboose.position)), 0.5, 0.6);
    }
    if (T.loose) {
      tail += tv * dt;
      tv = Math.max(0, tv - 0.24 * dt);
      /* and now it is in front */
      const gap = (((tail - s) % LENGTH) + LENGTH) % LENGTH;
      if (gap < 0.2 && gap > 0 && v > 0) {
        T.loose = false;
        ahead = true;
        snd('tillshut', T.p, 0.5);
        T.whistle();
      }
    } else tail = ahead ? s + 0.2 : s - 0.15 - GAP * (NC + 1) + 0.005;
    a = damp(a, (T.notch - 1.5) * 0.44, 12, dt);
    stick.rotation.z = -a;
    draw();
    L.localToWorld(T.p.copy(loco.position));
    if (w.here === S.zone) {
      click += v * dt;
      if (click > 0.24) {
        click -= 0.24;
        A.sfx('click', { p: T.p, v: 0.05 + 0.05 * Math.min(1, v), r: 1.7 + 0.5 * Math.random() });
      }
    }
  });
  return T;
}
