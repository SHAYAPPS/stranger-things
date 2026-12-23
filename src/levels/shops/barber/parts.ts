// The furniture of a barber who bought everything once, in 1949: two chairs that go up and down, a radio, bottles, a fish.
import * as THREE from 'three';
import type { World } from '../../../core/world';
import type { Builder } from '../../../gfx/builder';
import { glow, mat } from '../../../gfx/materials';
import { canvas } from '../../../core/util';
import { canvasTex } from '../../../gfx/textures';
import { A } from '../../../core/audio';
import { clamp, damp, PI, rng, smooth, TAU, V } from '../../../core/util';
import type { Shop } from '../shell';
import { M, part, snd, tick, type Sheet } from '../common-b';
type Lv = THREE.Object3D;
const free = (g: THREE.Object3D) => {
  g.traverse((o) => (o.matrixAutoUpdate = true));
  return g;
};
export interface Chair {
  /** the middle of the seat, wherever it is just now */
  p: THREE.Vector3;
  /** where a sitting person's feet are reckoned from (see the seat marks) */
  root: THREE.Vector3;
  /** how high it stands, 0 to 0.3, and which way it looks, in the shop */
  h: number;
  yaw: number;
  /** one push on the lever. Returns false when it is as high as it goes */
  pump(): boolean;
  /** let it down */
  sink(): void;
  /** give it a push round */
  spin(v: number): void;
  /** turn to this and stay there */
  to(yaw: number): void;
  v: number;
  /** the part that goes up and round: hang things on it, x across the arms, y from the floor, z forward */
  top: THREE.Object3D;
}
/** a barber's chair on its foot. `yaw`: which way it looks when nobody has touched it */
export function chair(w: World, S: Shop, b: Builder, L: Lv, x: number, z: number, yaw: number, hide: string): Chair {
  const white = mat(null, { rough: 0.35, key: 'enamel', side: THREE.DoubleSide });
  b.push().t(x, 0, z);
  b.use(M.chrome(), '#b8bcbc');
  b.lathe(
    0,
    0,
    0,
    [
      [0.36, 0],
      [0.36, 0.022],
      [0.33, 0.04],
      [0.16, 0.062],
      [0.105, 0.12],
      [0.1, 0.33],
      [0.0, 0.33],
    ],
    26,
  );
  b.solid(0, 0, 0, 0.62, 1.1, 0.62, { nocam: true });
  b.pop();
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  L.add(g);
  const up = part(g, 0, 0, 0, (q) => {
    q.use(M.chrome(), '#d4d8d8');
    q.cyl(0, 0.05, 0, 0.066, 0.066, 0.36, 18);
    q.cyl(0, 0.36, 0, 0.13, 0.16, 0.05, 18);
    /* the seat, in a pan of white enamel */
    q.use(white, '#f1ede0');
    q.box(0, 0.4, 0, 0.56, 0.1, 0.54, { r: 0.04 });
    for (const s of [1, -1]) {
      /* arms: a foot of enamel, a pad of leather */
      q.surf(
        10,
        3,
        (u, v) => {
          const k = u * TAU;
          return [s * (0.295 + Math.cos(k) * 0.028), 0.42 + v * 0.27, -0.02 + Math.sin(k) * (0.19 - 0.05 * Math.sin(v * PI))];
        },
        { closed: true, flip: s < 0 },
      );
    }
    q.use(M.shiny(), hide);
    q.box(0, 0.48, 0.01, 0.5, 0.1, 0.5, { r: 0.045 });
    q.push().t(0, 0.56, -0.23).rx(-0.2);
    q.box(0, 0, 0, 0.5, 0.52, 0.1, { r: 0.045 });
    q.use(white, '#f1ede0');
    q.box(0, 0.02, -0.052, 0.53, 0.5, 0.03, { r: 0.012 });
    q.use(M.chrome(), '#d4d8d8');
    for (const s of [1, -1]) q.bar(s * 0.07, 0.5, -0.02, s * 0.07, 0.62, 0.0, 0.009, 8);
    q.use(M.shiny(), hide);
    q.box(0, 0.6, 0.004, 0.27, 0.13, 0.08, { r: 0.035 });
    q.pop();
    for (const s of [1, -1]) q.box(s * 0.295, 0.69, -0.01, 0.085, 0.045, 0.4, { r: 0.02 });
    /* buttons, and the seam he has sewn himself */
    q.use(M.dark(), '#1c1210');
    for (const X of [-0.12, 0.12]) q.sphere(X, 0.586, 0.06, 0.012, 0.005, 0.012, 8, 5);
    /* the step for the feet */
    q.use(M.chrome(), '#d4d8d8');
    for (const s of [1, -1])
      q.tube(
        [
          [s * 0.19, 0.42, 0.24],
          [s * 0.19, 0.32, 0.36],
          [s * 0.17, 0.2, 0.44],
          [s * 0.17, 0.15, 0.47],
        ],
        0.014,
        7,
      );
    q.push().t(0, 0.15, 0.5).rx(0.22);
    q.box(0, 0, 0, 0.42, 0.016, 0.24, { r: 0.006 });
    q.use(M.dark(), '#2a2a2a');
    for (let i = 0; i < 5; i++) q.box(0, 0.016, -0.08 + i * 0.04, 0.34, 0.004, 0.012);
    q.pop();
    q.use(M.chrome(), '#c8a85a');
    q.pic(0, 0.44, 0.2715, 0.2, 0.04);
  });
  free(up);
  /* the lever, by the right foot of whoever cuts */
  const lever = free(
    part(g, 0.1, 0.3, -0.05, (q) => {
      q.use(M.chrome(), '#d4d8d8');
      q.tube(
        [
          [0, 0, 0],
          [0.14, -0.02, -0.1],
          [0.24, -0.04, -0.2],
        ],
        0.011,
        7,
      );
      q.use(M.dark(), '#1a1a1a');
      q.push()
        .t(0.25, -0.045, -0.21)
        .ry(0.85)
        .rz(PI / 2);
      q.cyl(0, -0.05, 0, 0.018, 0.018, 0.1, 10);
      q.pop();
    }),
  );
  const Q = { p: V(), root: V(), h: 0.06, yaw, v: 0, top: up } as unknown as Chair;
  let want = Q.h,
    kick = 0,
    aim: number | null = null,
    turn = 0;
  Q.pump = () => {
    kick = 1;
    if (want > 0.28) return false;
    want = Math.min(0.3, want + 0.048);
    snd('pump', Q.p, 0.8);
    return true;
  };
  Q.sink = () => {
    if (want <= 0) return;
    want = 0;
    snd('hiss', Q.p, 0.7);
  };
  Q.spin = (v) => {
    aim = null;
    Q.v = clamp(Q.v + v, -9, 9);
    snd('squeak', Q.p, 0.25, 0.6);
  };
  Q.to = (y) => (aim = y);
  const put = () => {
    g.rotation.y = Q.yaw;
    up.position.y = Q.h;
    Q.p.copy(S.at(x, 0.58 + Q.h, z));
    Q.root.copy(S.at(x, 0.58 + Q.h - 0.46, z));
  };
  put();
  tick(w, S, (dt) => {
    const o = Q.h,
      y = Q.yaw;
    /* up in little jumps, down in one long breath */
    Q.h = want > Q.h ? damp(Q.h, want, 13, dt) : Math.max(want, Q.h - 0.17 * dt);
    if (aim !== null) {
      const d = Math.atan2(Math.sin(aim - Q.yaw), Math.cos(aim - Q.yaw));
      Q.yaw += d * Math.min(1, dt * 3.4);
      Q.v = 0;
    } else {
      Q.v = damp(Q.v, 0, 0.55, dt);
      if (Math.abs(Q.v) < 0.03) Q.v = 0;
      Q.yaw += Q.v * dt;
      turn += Math.abs(Q.v) * dt;
      if (turn > PI) {
        turn = 0;
        A.sfx('creak', { p: Q.p, v: 0.05 + 0.02 * Math.abs(Q.v), r: 1.9 });
      }
    }
    kick = damp(kick, 0, 7, dt);
    lever.rotation.x = 0.4 * Math.sin(kick * PI);
    if (o !== Q.h || y !== Q.yaw) put();
  });
  return Q;
}
/** a pike-perch on a board. `len(n)`: how long it is by now, 0 = as caught. The board gets longer too */
export function fish(L: Lv, P: Sheet, x: number, y: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  L.add(g);
  const W = 0.6;
  part(g, 0, 0, 0, (b) => {
    b.use(M.wood(), '#6a3f22');
    b.surf(
      40,
      1,
      (u, v) => {
        const a = u * TAU,
          c = Math.cos(a),
          s = Math.sin(a),
          k = Math.pow(Math.pow(Math.abs(c), 3) + Math.pow(Math.abs(s), 3), -1 / 3);
        return [c * k * W * 0.6, s * k * 0.17, 0.03 * (1 - v)];
      },
      { closed: true, flip: true },
    );
    b.prism(
      Array.from({ length: 40 }, (_, i) => {
        const a = (i / 40) * TAU,
          c = Math.cos(a),
          s = Math.sin(a),
          k = Math.pow(Math.pow(Math.abs(c), 3) + Math.pow(Math.abs(s), 3), -1 / 3);
        return [c * k * W * 0.6, s * k * 0.17] as [number, number];
      }),
      0.028,
      0.03,
    );
    P.pic(b, 'fish', 0, -0.128, 0.0325, 0.27);
  });
  /* what he has screwed on since: other wood, his own screws */
  const more = [1, 2, 3].flatMap((i) =>
    [1, -1].map((s) => {
      const m = part(g, s * (W * 0.6 + 0.045 + (i - 1) * 0.1), 0, 0, (b) => {
        b.use(M.wood(), ['#b88450', '#8a5a34', '#d0a468'][i - 1]);
        b.box(0, -0.12 + i * 0.012, 0.014, 0.1, 0.24 - i * 0.024, 0.028, { r: 0.004 });
        b.use(M.chrome(), '#a8acac');
        for (const q of [1, -1]) b.cyl(-s * 0.03, q * 0.07, 0.027, 0.006, 0.006, 0.0, 8);
        b.box(-s * 0.055, -0.03, 0.03, 0.05, 0.06, 0.003);
      });
      m.visible = false;
      return { m, i };
    }),
  );
  const f = free(
    part(g, 0, 0.03, 0.05, (b) => {
      /* head to the left. Length 1, scaled when it is hung up */
      const R = (u: number) => 0.112 * Math.pow(Math.sin(PI * Math.pow(clamp(u * 1.02, 0, 1), 0.62)), 0.72) + 0.012;
      b.use(M.shiny(), '#8a7a34');
      b.surf(
        30,
        18,
        (u, v) => {
          const a = v * TAU,
            r = R(u),
            s = Math.sin(a);
          return [-0.5 + u * 0.86, Math.cos(a) * r * (Math.cos(a) > 0 ? 1.05 : 0.9), s * r * 0.5];
        },
        {
          closed: true,
          shade: (u, v) => {
            const c = Math.cos(v * TAU);
            return (c < -0.35 ? 1.9 : 1 - 0.35 * Math.max(0, c)) * (1 - 0.42 * Math.max(0, Math.sin(u * 34 + Math.sin(v * 9))) * (c > -0.2 ? 1 : 0));
          },
        },
      );
      const fin = (pts: number[][], c: string) => {
        b.use(mat(null, { rough: 0.6, side: THREE.DoubleSide, key: 'fishfin' }), c);
        const o = pts[0];
        for (let i = 1; i < pts.length - 1; i++) {
          const q = [o, pts[i], pts[i + 1], pts[i + 1]].map(([X, Y, Z = 0]) => [X, Y, Z]) as [number, number, number][];
          b.quad(q[0], q[1], q[2], q[3]);
        }
      };
      fin(
        [
          [0.33, 0],
          [0.52, 0.12],
          [0.485, 0.02],
          [0.485, -0.02],
          [0.52, -0.12],
        ],
        '#9a7a3a',
      );
      fin(
        [
          [-0.12, 0.1],
          [-0.1, 0.19],
          [-0.02, 0.2],
          [0.06, 0.16],
          [0.1, 0.09],
        ],
        '#7a6a30',
      );
      fin(
        [
          [0.16, 0.075],
          [0.17, 0.14],
          [0.25, 0.12],
          [0.28, 0.05],
        ],
        '#7a6a30',
      );
      fin(
        [
          [0.1, -0.075],
          [0.15, -0.14],
          [0.22, -0.12],
          [0.24, -0.045],
        ],
        '#b8904a',
      );
      fin(
        [
          [-0.2, -0.03, 0.05],
          [-0.09, -0.09, 0.075],
          [-0.08, -0.04, 0.07],
        ],
        '#b8904a',
      );
      /* an eye that has seen the ceiling since 1961 */
      b.use(M.shiny(), '#e8d890');
      b.sphere(-0.405, 0.03, 0.032, 0.017, 0.017, 0.012, 12, 8);
      b.use(M.dark(), '#0c0c0c');
      b.sphere(-0.405, 0.03, 0.041, 0.009, 0.009, 0.005, 10, 6);
      b.use(M.dark(), '#3a2a14');
      b.bar(-0.497, -0.012, 0.012, -0.43, -0.022, 0.036, 0.003, 5);
      /* gill */
      b.tube(
        Array.from({ length: 6 }, (_, i) => {
          const a = -0.9 + i * 0.36;
          return [-0.33 + Math.cos(a) * 0.03, 0.01 + Math.sin(a) * 0.075, 0.05 - Math.abs(a) * 0.012];
        }),
        0.0035,
        5,
      );
    }),
  );
  const Q = {
    p: g.localToWorld(V(0, 0, 0.05)),
    n: 0,
    /** 0 = 14 inches, 6 = as long as he says today */
    len(n: number) {
      Q.n = n;
      const l = 0.5 + n * 0.115;
      f.scale.set(l, 0.62 + n * 0.075, 0.8 + n * 0.05);
      for (const m of more) m.m.visible = l > W * 1.2 - 0.02 + (m.i - 1) * 0.2;
      g.updateMatrixWorld(true);
    },
  };
  g.updateMatrixWorld(true);
  Q.p.copy(g.localToWorld(V(0, 0, 0.05)));
  Q.len(0);
  return Q;
}
/** the pole outside: a glass cylinder in which the stripes never arrive anywhere */
export function pole(w: World, to: Lv, x: number, y: number, z: number, lit: boolean, still = false) {
  const [c, g] = canvas(64, 128);
  g.fillStyle = '#f4efe2';
  g.fillRect(0, 0, 64, 128);
  for (const [o, col] of [
    [0, '#b3261e'],
    [64, '#2a4a7a'],
  ] as [number, string][]) {
    g.fillStyle = col;
    for (const k of [-128, 0, 128]) {
      g.beginPath();
      g.moveTo(0, o + k);
      g.lineTo(64, o + k - 128);
      g.lineTo(64, o + k - 100);
      g.lineTo(0, o + k + 28);
      g.fill();
    }
  }
  const t = canvasTex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  w.disposables.push(t);
  const G = new THREE.Group();
  G.position.set(x, y, z);
  to.add(G);
  part(G, 0, 0, 0, (b) => {
    b.use(M.chrome(), '#d4d8d8');
    for (const s of [0, 1]) {
      const Y = s ? 0.72 : 0;
      b.cyl(0, Y - 0.02, 0, 0.085, 0.085, 0.045, 20);
      b.cyl(0, s ? Y + 0.025 : Y - 0.075, 0, s ? 0.08 : 0.03, s ? 0.03 : 0.08, 0.055, 20);
      b.box(0, Y - 0.005, -0.09, 0.05, 0.03, 0.14);
    }
    b.sphere(0, 0.835, 0, 0.036, 0.036, 0.036, 14, 10);
  });
  const paint = mat(null, { map: t, rough: 0.25, vc: false, key: 'barberpole' }) as THREE.MeshStandardMaterial,
    bright = glow('#ffffff', 1.05, { map: t });
  paint.map = t;
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.7, 22, 1, true), lit && !still ? bright : paint);
  p.position.y = 0.36;
  G.add(p);
  let k = still ? 0 : 1;
  w.ups.push((dt) => (t.offset.y = (t.offset.y - dt * 0.16 * k) % 1));
  return {
    /** it turns, and at night there is a lamp in it */
    on(v: boolean) {
      k = v ? 1 : 0;
      p.material = lit && v ? bright : paint;
    },
  };
}
/** the wireless on its shelf: walnut, one warm dial, a cloth that has yellowed */
export function wireless(b: Builder, P: Sheet, x: number, y: number, z: number, yaw: number) {
  b.push().t(x, y, z).ry(yaw);
  b.use(M.wood(), '#6a3a1c');
  b.box(0, 0, 0, 0.44, 0.27, 0.2, { r: 0.035 });
  b.use(M.cloth(), '#b89a62');
  b.pic(-0.075, 0.145, 0.1006, 0.24, 0.19);
  b.use(M.wood(), '#8a5228');
  for (let i = 0; i < 3; i++) b.box(-0.075, 0.075 + i * 0.05, 0.102, 0.24, 0.008, 0.006);
  const dial = glow('#ffdf9a', 0.8, { vc: true, map: P.tex });
  b.use(dial, '#ffffff');
  const [u0, v0, u1, v1] = P.uv('dial');
  b.pic(0.125, 0.18, 0.1012, 0.13, 0.07, u0, v0, u1, v1);
  b.use(M.dark(), '#2a1408');
  for (const X of [0.09, 0.16]) {
    b.push()
      .t(X, 0.075, 0.1)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.021, 0.018, 0.022, 14);
    b.pop();
  }
  b.pop();
  return dial;
}
/** bottles in a row from x0 on: bay rum, tonic, something blue. Returns how far it got */
export function bottles(b: Builder, P: Sheet, x0: number, x1: number, y: number, z: number, seed: number) {
  const r = rng(seed),
    glass = mat(null, { rough: 0.08, metal: 0.1, transparent: true, opacity: 0.72, env: 1.8, key: 'tonic' }),
    col = ['#b8641e', '#2f6a4a', '#c8a030', '#7a2230', '#3a6a9a', '#e4dcc4', '#8a4a1c'];
  let x = x0;
  while (x < x1) {
    const R = r.r(0.022, 0.034),
      h = r.r(0.11, 0.17),
      c = r.pick(col);
    b.use(glass, c);
    b.lathe(
      x + R,
      y,
      z + r.r(-0.02, 0.02),
      [
        [R, 0],
        [R, h * 0.72],
        [R * 0.4, h * 0.9],
        [R * 0.36, h],
      ],
      12,
    );
    b.use(M.dark(), r() < 0.5 ? '#1c1a18' : '#c8a85a');
    b.cyl(x + R, y + h, z, R * 0.46, R * 0.42, 0.022, 10);
    P.pic(b, 'label' + r.i(0, 2), x + R, y + h * 0.36, z + R + 0.0215, R * 1.7);
    x += R * 2 + r.r(0.012, 0.05);
  }
}
/** the tall jar: water as blue as nothing else in town, and six combs that never dry */
export function combs(b: Builder, x: number, y: number, z: number) {
  b.push().t(x, y, z);
  b.use(M.chrome(), '#d4d8d8');
  b.cyl(0, 0, 0, 0.05, 0.05, 0.014, 18);
  b.cyl(0, 0.212, 0, 0.049, 0.045, 0.02, 18);
  b.sphere(0, 0.245, 0, 0.012, 0.014, 0.012, 10, 7);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    b.push()
      .t(Math.sin(a) * 0.02, 0.022, Math.cos(a) * 0.02)
      .ry(a + 0.5)
      .rx(0.07);
    b.use(M.dark(), ['#1a1a1a', '#e8dcc0', '#6a3a1c', '#1a1a1a', '#b5261c', '#e8dcc0'][i]);
    b.box(0, 0, 0, 0.005, 0.17, 0.02);
    b.pop();
  }
  b.use(mat(null, { rough: 0.04, metal: 0.05, transparent: true, opacity: 0.55, env: 1.6, key: 'combwater' }), '#1f7ac8');
  b.cyl(0, 0.014, 0, 0.043, 0.043, 0.152, 18);
  b.use(M.glass(), '#e4f0f0');
  b.cyl(0, 0.014, 0, 0.047, 0.047, 0.2, 18, { cap: false });
  b.pop();
}
/** what has fallen today: small curls of three colors round the chairs, or all of it in a heap */
export function hair(to: Lv, at: [number, number][], seed: number, heap: [number, number] | null, cols: string[]) {
  const r = rng(seed),
    N = 110;
  return part(to, 0, 0, 0, (b) => {
    b.use(mat(null, { rough: 0.9, side: THREE.DoubleSide, key: 'curls' }), cols[0]);
    for (let i = 0; i < N; i++) {
      const c = cols[r.i(0, cols.length - 1)],
        o = at[i % at.length],
        a = r() * TAU,
        d = heap ? Math.pow(r(), 0.7) * 0.22 : 0.42 + Math.pow(r(), 0.8) * 0.5,
        x = (heap ? heap[0] : o[0]) + Math.sin(a) * d,
        z = (heap ? heap[1] : o[1]) + Math.cos(a) * d,
        y = 0.022 + (heap ? 0.07 * smooth(0.24, 0, d) * r() : 0);
      b.col(c);
      b.push()
        .t(x, y, z)
        .ry(r() * TAU)
        .rz(heap ? r.r(-0.5, 0.5) : 0);
      const R = r.r(0.008, 0.02),
        n = 5,
        t = r.r(2.2, 4.6);
      for (let k = 0; k < n; k++) {
        const p = (q: number, s: number): [number, number, number] => {
          const e = (q / n) * t;
          return [Math.cos(e) * (R + s), 0.003 * Math.sin(e * 2) + 0.002, Math.sin(e) * (R + s)];
        };
        b.quad(p(k, 0), p(k, 0.0035), p(k + 1, 0.0035), p(k + 1, 0));
      }
      b.pop();
    }
  });
}
