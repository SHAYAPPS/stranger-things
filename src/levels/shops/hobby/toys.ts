// Toys that do something: a goose in a box, a tin frog, the old horse, jars of marbles, balsa gliders that fly once.
// And toys that hang on the walls and look back: kites and faces.
import * as THREE from 'three';
import type { World } from '../../../core/world';
import type { Builder } from '../../../gfx/builder';
import { E } from '../../../core/engine';
import { A } from '../../../core/audio';
import { clamp, damp, noise2, PI, rng, smooth, TAU, V } from '../../../core/util';
import { M, part, snd, tick, type Sheet } from '../common-b';
import { flag } from '../../../play/state';
import type { Shop } from '../shell';
import type { Train } from './train';
type Lv = THREE.Object3D;
const free = <T extends THREE.Object3D>(g: T) => (g.traverse((c) => (c.matrixAutoUpdate = true)), g);
// ---- the goose
export interface Goose {
  /** turn the handle: it plays, and nothing comes out. Seconds it takes */
  crank(): number;
  /** back into the box */
  shut(): void;
  readonly out: boolean;
  p: THREE.Vector3;
}
/** nine notes of a small tune of ours, as pitch over middle c */
const TUNE = [1, 1.26, 1.5, 1.26, 1.68, 1.5, 1.26, 1.12, 1, 0.84, 1, 1.26, 1.12, 0.94, 1.12, 1.26, 1];
/** a jack-in-the-box with a goose in it. It never comes out while you turn the handle: it waits until you have gone */
export function goose(w: World, S: Shop, L: Lv, x: number, y: number, z: number, yaw: number): Goose {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  L.add(g);
  part(g, 0, 0, 0, (b) => {
    b.use(M.paint(), '#b5342a');
    b.box(0, 0, 0, 0.19, 0.17, 0.19, { r: 0.006 });
    b.col('#f0dca8');
    for (const [a, c] of [
      [0, 0],
      [PI / 2, 0],
      [-PI / 2, 0],
    ]) {
      b.push().ry(a);
      b.box(0, 0.03, 0.0955, 0.13, 0.11, 0.002);
      b.col('#2f5a6a');
      b.push()
        .t(0, 0.085, 0.097)
        .rz(PI / 4);
      b.box(0, -0.028, 0, 0.056, 0.056, 0.002);
      b.pop();
      b.col('#f0dca8');
      b.pop();
      void c;
    }
  });
  const lid = free(
    part(g, 0, 0.17, -0.095, (b) => {
      b.use(M.paint(), '#c83c30');
      b.box(0, 0, 0.095, 0.194, 0.012, 0.194, { r: 0.004 });
    }),
  );
  const handle = free(
    part(g, 0.097, 0.09, 0.02, (b) => {
      b.use(M.chrome(), '#c8c4b4');
      b.bar(0, 0, 0, 0.026, 0, 0, 0.004, 6);
      b.bar(0.026, 0, 0, 0.026, 0.045, 0, 0.004, 6);
      b.use(M.paint(), '#1c1a1a');
      b.bar(0.026, 0.045, 0, 0.056, 0.045, 0, 0.008, 8);
    }),
  );
  const bird = free(
    part(g, 0, 0.06, 0, (b) => {
      b.use(M.cloth(), '#d8a83a');
      /* a spring in a sleeve, a ruff, and all neck */
      b.surf(
        12,
        18,
        (u, v) => {
          const a = u * TAU,
            r = 0.052 + 0.007 * Math.sin(v * 44);
          return [Math.sin(a) * r, v * 0.2, Math.cos(a) * r];
        },
        { closed: true },
      );
      b.col('#f4f0e4');
      b.surf(
        24,
        2,
        (u, v) => {
          const a = u * TAU,
            r = 0.045 + v * 0.055;
          return [Math.sin(a) * r, 0.2 + 0.014 * Math.sin(u * TAU * 9) * v + v * 0.01, Math.cos(a) * r];
        },
        { closed: true },
      );
      b.use(M.matte(), '#f6f2e8');
      const sp: [number, number, number, number][] = [
        [0, 0.2, 0.04, 0.038],
        [-0.004, 0.27, 0.027, 0.027],
        [-0.002, 0.34, 0.025, 0.025],
        [0.012, 0.39, 0.032, 0.034],
        [0.022, 0.425, 0.03, 0.03],
        [0.024, 0.45, 0.004, 0.004],
      ];
      b.surf(
        14,
        15,
        (u, v) => {
          const k = v * 5,
            i = Math.min(4, Math.floor(k)),
            f = smooth(0, 1, k - i),
            q = [0, 1, 2, 3].map((j) => sp[i][j] + (sp[i + 1][j] - sp[i][j]) * f),
            a = u * TAU;
          return [Math.sin(a) * q[2], q[1], q[0] + Math.cos(a) * q[3]];
        },
        { closed: true },
      );
      b.use(M.paint(), '#e8842a');
      b.push().t(0, 0.392, 0.05).rx(0.12);
      b.surf(
        8,
        4,
        (u, v) => {
          const a = u * TAU,
            r = (1 - v * 0.55) * 0.015;
          return [Math.sin(a) * r * (1 + v * 0.7), Math.cos(a) * r * (1 - v * 0.65), v * 0.052 - 0.008];
        },
        { closed: true, flip: true },
      );
      b.box(0, -0.008, 0.044, 0.028, 0.012, 0.006, { r: 0.002 });
      b.pop();
      b.use(M.dark(), '#0e0c0c');
      for (const s of [1, -1]) b.sphere(s * 0.0255, 0.408, 0.032, 0.0055, 0.0065, 0.0055, 8, 6);
    }),
  );
  const p = g.localToWorld(V(0, 0.2, 0.05));
  let state = 0,
    t = 0,
    turn = 0,
    spin = 0,
    note = 0,
    nt = 0,
    k = 0,
    kv = 0,
    wait = 9;
  const Q = {
    p,
    get out() {
      return state === 2;
    },
    crank() {
      if (state === 2) return 0;
      if (spin <= 0) nt = 0;
      spin = 2.6;
      state = 1;
      wait = 9;
      return 2.7;
    },
    shut() {
      if (state !== 2) return;
      state = 0;
      snd('squeak', p, 0.8, 1.3);
      A.sfx('shut', { p, v: 0.12, r: 2.4 });
    },
  } as Goose;
  tick(w, S, (dt) => {
    t += dt;
    if (spin > 0) {
      spin -= dt;
      turn += dt * 5.2;
      nt -= dt;
      if (nt <= 0) {
        nt = 0.29;
        snd('plink', p, 0.8, TUNE[note++ % TUNE.length]);
      }
    } else if (state === 1) {
      /* it is ready. It waits until nobody is looking, or until somebody has stopped waiting */
      wait -= dt;
      const d = E.player.pos.distanceTo(p);
      if (d > 2.7 || wait < 0) {
        state = 2;
        kv = 9;
        snd('honk', p, 1);
        A.sfx('swing', { p, v: 0.35, r: 2 });
      }
    }
    const to = state === 2 ? 1 : 0;
    kv += ((to - k) * 260 - kv * 7) * dt;
    if (!to) {
      kv = 0;
      k = damp(k, 0, 9, dt);
    } else k += kv * dt;
    k = clamp(k, 0, 1.5);
    const up = Math.max(0.0, k);
    bird.visible = up > 0.03;
    bird.scale.set(1, 0.24 + 0.76 * up, 1);
    bird.rotation.x = Math.sin(t * 11) * 0.09 * clamp(Math.abs(kv) * 0.4, 0, 1);
    bird.rotation.z = Math.sin(t * 9.1) * 0.12 * clamp(Math.abs(kv) * 0.4, 0, 1);
    lid.rotation.x = -clamp(up * 2.4, 0, 1.95);
    handle.rotation.x = turn;
  });
  return Q;
}
// ---- the frog
/** a tin frog that hops along something `len` long, from one end to the other, and then back. It starts at x, y, z going along yaw */
export function frog(w: World, S: Shop, L: Lv, x: number, y: number, z: number, yaw: number, len: number) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  L.add(g);
  const f = free(
    part(g, 0, 0, 0, (b) => {
      b.use(M.shiny(), '#3f8a3a');
      b.sphere(0, 0.026, 0, 0.027, 0.02, 0.038, 12, 8);
      b.sphere(0, 0.037, 0.024, 0.021, 0.014, 0.018, 10, 7);
      b.col('#d8d06a');
      b.sphere(0, 0.018, 0.003, 0.023, 0.014, 0.034, 10, 6);
      b.col('#3f8a3a');
      for (const s of [1, -1]) {
        b.sphere(s * 0.026, 0.016, -0.016, 0.01, 0.013, 0.019, 8, 6);
        b.box(s * 0.031, 0, -0.006, 0.014, 0.004, 0.03);
        b.bar(s * 0.02, 0.02, 0.022, s * 0.026, 0.002, 0.032, 0.004, 6);
        b.sphere(s * 0.012, 0.05, 0.022, 0.0075, 0.0075, 0.0075, 8, 6);
      }
      b.col('#141414');
      for (const s of [1, -1]) b.sphere(s * 0.014, 0.052, 0.0275, 0.0038, 0.0044, 0.0035, 6, 5);
    }),
  );
  const key = free(
    part(f, 0.026, 0.028, -0.004, (b) => {
      b.use(M.chrome(), '#d8b868');
      b.bar(0, 0, 0, 0.014, 0, 0, 0.0022, 6);
      b.box(0.017, -0.009, 0, 0.0024, 0.018, 0.01);
      b.box(0.017, -0.002, 0, 0.003, 0.004, 0.024);
    }),
  );
  let on = -1,
    d = 0,
    dir = 1,
    last = 0;
  const n = Math.round(len / 0.13),
    at = g.localToWorld(V(0, 0.05, 0));
  tick(w, S, (dt) => {
    if (on < 0) return;
    on += dt;
    if (on < 0.8) {
      key.rotation.x -= dt * 9;
      return;
    }
    const q = (on - 0.8) / 0.42,
      i = Math.min(n, Math.floor(q)),
      k = i >= n ? 0 : q - i,
      j = smooth(0.12, 0.72, k),
      h = Math.sin(clamp((k - 0.12) / 0.6, 0, 1) * PI);
    if (i !== last) {
      last = i;
      snd('flip', at, 0.18, 2.6);
    }
    d = ((i + j) / n) * len;
    f.position.set(0, h * 0.055, dir > 0 ? d : len - d);
    f.rotation.set(-h * 0.35 + (k < 0.12 ? 0.08 : 0), dir > 0 ? 0 : PI, 0);
    key.rotation.x += dt * 5;
    at.copy(g.localToWorld(V(0, 0.05, f.position.z)));
    if (i >= n) {
      on = -1;
      dir = -dir;
      f.rotation.set(0, dir > 0 ? 0 : PI, 0);
    }
  });
  return {
    p: at,
    go() {
      if (on < 0) {
        on = 0;
        last = 0;
        snd('windup', at, 0.6);
      }
      return 0.8 + n * 0.42;
    },
  };
}
// ---- the horse in the window
/** the ears are worn down to the wood. `push()` and it rocks */
export function horse(w: World, to: Lv, P: Sheet, x: number, y: number, z: number, yaw: number) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  to.add(g);
  const h = free(
    part(g, 0, 0, 0, (b) => {
      const S2 = (sp: number[][], su = 14, seg = 3) =>
        b.surf(
          su,
          (sp.length - 1) * seg,
          (u, v) => {
            const n = sp.length - 1,
              k = v * n,
              i = Math.min(n - 1, Math.floor(k)),
              f = k - i,
              e = f * f * (3 - 2 * f),
              q = [0, 1, 2, 3, 4].map((j) => sp[i][j] + (sp[i + 1][j] - sp[i][j]) * e),
              a = u * TAU;
            /* x: length, y: height, half widths: across, up, and how far the ring leans */
            return [Math.sin(a) * q[2], q[1] + Math.cos(a) * q[3] * Math.cos(q[4]), q[0] - Math.cos(a) * q[3] * Math.sin(q[4])];
          },
          { closed: true },
        );
      b.use(M.shiny(), '#d8c8a8');
      S2([
        [-0.27, 0.45, 0.004, 0.004, 0],
        [-0.25, 0.46, 0.075, 0.09, 0],
        [-0.12, 0.45, 0.098, 0.105, 0],
        [0.06, 0.45, 0.09, 0.1, 0],
        [0.2, 0.47, 0.088, 0.112, 0],
        [0.255, 0.49, 0.05, 0.07, 0],
        [0.27, 0.49, 0.004, 0.004, 0],
      ]);
      /* neck and head */
      S2([
        [0.13, 0.5, 0.058, 0.1, 0.85],
        [0.23, 0.6, 0.05, 0.078, 0.9],
        [0.295, 0.71, 0.042, 0.062, 0.8],
        [0.32, 0.77, 0.043, 0.056, 0.35],
        [0.37, 0.755, 0.04, 0.05, -0.35],
        [0.43, 0.7, 0.03, 0.034, -0.6],
        [0.465, 0.665, 0.028, 0.03, -0.7],
        [0.478, 0.652, 0.004, 0.004, -0.7],
      ]);
      /* worn where every child in Marrow has held on */
      b.use(M.wood(), '#c89a68');
      for (const s of [1, -1]) {
        b.push()
          .t(s * 0.028, 0.815, 0.3)
          .rz(-s * 0.2);
        b.cyl(0, 0, 0, 0.014, 0.004, 0.05, 6);
        b.pop();
        b.bar(s * 0.045, 0.7, 0.29, s * 0.13, 0.7, 0.29, 0.011, 8);
      }
      b.use(M.shiny(), '#d8c8a8');
      const leg = (s: number, z0: number, z1: number) => {
        b.tube(
          [
            [s * 0.062, 0.42, z0],
            [s * 0.078, 0.27, z0 + (z1 - z0) * 0.42],
            [s * 0.09, 0.14, z1],
          ],
          (t) => 0.04 - 0.02 * t,
          8,
        );
      };
      for (const s of [1, -1]) {
        leg(s, 0.17, 0.33);
        leg(s, -0.18, -0.34);
      }
      b.use(M.dark(), '#2a1c16');
      for (const s of [1, -1]) {
        b.box(s * 0.09, 0.095, 0.335, 0.042, 0.05, 0.056, { r: 0.01 });
        b.box(s * 0.09, 0.095, -0.345, 0.042, 0.05, 0.056, { r: 0.01 });
        b.sphere(s * 0.038, 0.765, 0.36, 0.0085, 0.0095, 0.0085, 8, 6);
        b.sphere(s * 0.018, 0.676, 0.462, 0.005, 0.005, 0.005, 6, 5);
      }
      /* mane and tail */
      b.use(M.cloth(), '#3a2418');
      for (let i = 0; i < 13; i++) {
        const k = i / 12,
          Z = 0.32 - k * 0.2,
          Y = 0.83 - k * 0.24;
        b.tube(
          [
            [0, Y, Z],
            [0.03, Y - 0.02, Z - 0.03],
            [0.056 + 0.01 * Math.sin(i * 3), Y - 0.1 - 0.02 * (i % 3), Z - 0.02],
          ],
          (t) => 0.014 * (1 - 0.7 * t),
          5,
        );
      }
      for (let i = 0; i < 6; i++)
        b.tube(
          [
            [0, 0.5, -0.25],
            [(i - 2.5) * 0.006, 0.48, -0.33],
            [(i - 2.5) * 0.014, 0.35 - (i % 2) * 0.03, -0.375 - 0.012 * (i % 3)],
            [(i - 2.5) * 0.018, 0.24 - (i % 3) * 0.02, -0.36],
          ],
          (t) => 0.015 * (1 - 0.6 * t),
          5,
        );
      /* the saddle has been red */
      b.use(M.shiny(), '#8a2f24');
      b.surf(10, 8, (u, v) => {
        const a = (u - 0.5) * 2.1;
        return [Math.sin(a) * 0.106, 0.455 + Math.cos(a) * (0.114 + 0.024 * Math.pow(Math.abs(v - 0.5) * 2, 3)), 0.09 - v * 0.24];
      });
      b.use(M.dark(), '#4a2a1c');
      b.tube(
        [
          [-0.05, 0.71, 0.4],
          [0, 0.69, 0.42],
          [0.05, 0.71, 0.4],
          [0.075, 0.72, 0.28],
          [0, 0.6, 0.1],
          [-0.075, 0.72, 0.28],
          [-0.05, 0.71, 0.4],
        ],
        0.005,
        5,
      );
      /* rockers */
      b.use(M.wood(), '#8c2f24');
      for (const s of [1, -1]) {
        b.surf(26, 4, (u, v) => {
          const a = (u - 0.5) * 1.22,
            r0 = 0.86,
            q = [
              [-0.013, 0],
              [0.013, 0],
              [0.013, 0.05],
              [-0.013, 0.05],
              [-0.013, 0],
            ][Math.round(v * 4)];
          return [s * 0.098 + q[0], r0 - Math.cos(a) * (r0 - q[1]) + 0.002, Math.sin(a) * (r0 - q[1])];
        });
      }
      for (const Z of [0.34, -0.34]) b.box(0, 0.068, Z, 0.2, 0.024, 0.05);
      b.use(M.chrome(), '#d8b868');
      for (const s of [1, -1]) b.cyl(s * 0.07, 0.38, 0.01, 0.018, 0.018, 0.004, 10);
      void P;
      void noise2;
    }),
  );
  let a = 0,
    v = 0,
    was = 0;
  const p = g.localToWorld(V(0, 0.6, 0));
  w.ups.push((dt) => {
    if (!v && !a) return;
    v += (-a * 15 - v * 0.42) * dt;
    a += v * dt;
    if (Math.sign(a) !== Math.sign(was) && Math.abs(v) > 0.12)
      A.sfx('creak', { p, v: clamp(Math.abs(v) * 0.16, 0, 0.22), r: 1.5 + 0.3 * Math.sign(v) });
    was = a;
    if (Math.abs(a) < 0.0015 && Math.abs(v) < 0.006) a = v = 0;
    /* it rolls on a round foot */
    h.rotation.x = a;
    h.position.set(0, 0.86 - 0.86 * Math.cos(a), 0.86 * a - 0.86 * Math.sin(a));
  });
  return { p, push: () => ((v += 0.95), void 0), g };
}
// ---- marbles
/** a row of jars along x, each with its own kind. `dip(i)`: a hand goes in */
export function jars(w: World, S: Shop, b: Builder, P: Sheet, L: Lv, x: number, y: number, z: number, yaw: number, n = 8) {
  const KIND = [
      ['#4a8a5a', '#e8e4d0', '#c8a03a'],
      ['#eeeae0', '#dfe8e8', '#f4efe2'],
      ['#a8acae', '#8a8e90', '#c4c8c8'],
      ['#7a1f1c', '#8c2a20', '#e0d4bc'],
      ['#a8623a', '#8a7a62', '#6a5a7a'],
      ['#3a6ab0', '#e8c84a', '#d8522a'],
      ['#5a7a8a', '#b8b0a0', '#7a5a4a'],
      ['#3a5a3a', '#6a4a3a', '#c8d0d0'],
    ],
    r = rng(77),
    step = 0.17,
    R = 0.066,
    H = 0.17,
    F = 0.105;
  const geo = new THREE.SphereGeometry(0.0125, 7, 5),
    per = 34,
    m = new THREE.InstancedMesh(geo, M.shiny(), n * per),
    rest: THREE.Vector3[] = [],
    mm = new THREE.Matrix4(),
    col = new THREE.Color();
  /* M.shiny() wants a color in every corner of the mesh */
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3));
  b.push().t(x, y, z).ry(yaw);
  for (let i = 0; i < n; i++) {
    const X = (i - (n - 1) / 2) * step;
    /* what one sees of the lower ones is color */
    b.use(M.shiny(), KIND[i][0]);
    b.cyl(X, 0.006, 0, R - 0.011, R - 0.011, F - 0.018, 16);
    b.use(M.glass(), '#dfeceb');
    b.cyl(X, 0, 0, R, R, H, 20, { cap: false });
    b.use(M.chrome(), '#c8b070');
    b.cyl(X, H, 0, R + 0.002, R + 0.002, 0.005, 20, { cap: false });
    b.push().t(X, 0.05, R + 0.0016);
    P.pic(b, 'jar ' + i, 0, 0, 0, 0.074);
    b.pop();
    for (let k = 0; k < per; k++) {
      const side = k < 20,
        a = side ? (k / 10) * TAU + (k >= 10 ? 0.3 : 0) : r() * TAU,
        q = side ? R - 0.0145 : Math.sqrt(r()) * (R - 0.018),
        h = side ? 0.018 + ((k / 10) | 0) * 0.05 + r.r(0, 0.022) : F - 0.012 + r() * 0.012;
      const p = V(X + Math.sin(a) * q, h, Math.cos(a) * q);
      rest.push(p);
      mm.makeTranslation(p.x, p.y, p.z);
      m.setMatrixAt(i * per + k, mm);
      m.setColorAt(i * per + k, col.set(KIND[i][k % 3]));
    }
  }
  b.pop();
  m.position.set(x, y, z);
  m.rotation.y = yaw;
  L.add(m);
  L.updateMatrixWorld(true);
  const at = m.localToWorld(V(0, 0.2, 0));
  let t = -1,
    j = 0;
  tick(w, S, (dt) => {
    if (t < 0) return;
    t += dt;
    const q = Math.exp(-t * 2.6);
    for (let k = 0; k < per; k++) {
      const p = rest[j * per + k],
        up = k >= 20 ? 1 : 0.15;
      mm.makeTranslation(
        p.x + 0.006 * q * up * Math.sin(t * 31 + k * 7),
        p.y + 0.02 * q * up * Math.abs(Math.sin(t * 13 + k * 3.1)),
        p.z + 0.006 * q * up * Math.cos(t * 27 + k * 5),
      );
      m.setMatrixAt(j * per + k, mm);
    }
    m.instanceMatrix.needsUpdate = true;
    if (t > 2) t = -1;
  });
  return {
    p: at,
    /** where jar i stands, over its rim */
    jar: (i: number) => m.localToWorld(V((i - (n - 1) / 2) * step, 0.2, 0)),
    dip(i: number) {
      if (t >= 0) return;
      t = 0;
      j = i;
      snd('marbles', m.localToWorld(V((i - (n - 1) / 2) * step, 0.15, 0)), 0.9);
    },
  };
}
// ---- gliders
export type Spot = 'street' | 'horse' | 'counter' | 'train' | 'hill' | 'lamp';
/** where they have come down so far. It is remembered over the days: he leaves them lying */
export const FLOWN = 'hobby.gliders';
export const flown = () => ((flag(FLOWN) as string) || '').split(' ').filter(Boolean) as Spot[];
/** where a glider can come down, in the shop, and how it lies there */
export interface Landing {
  p: [number, number, number];
  yaw: number;
  pitch?: number;
  roll?: number;
}
const balsa = (b: Builder) => {
  b.use(M.wood(), '#ecd6a4');
  b.box(0, -0.004, 0, 0.006, 0.012, 0.3);
  b.box(0, 0.008, 0.03, 0.34, 0.003, 0.055);
  b.box(0, 0.006, -0.128, 0.13, 0.003, 0.034);
  b.push().t(0, 0.006, -0.128);
  b.prism(
    [
      [-0.002, 0],
      [0.002, 0],
      [0.002, 0.05],
      [-0.002, 0.05],
    ],
    -0.02,
    0.018,
  );
  b.pop();
  b.use(M.paint(), '#b5261c');
  b.box(0, -0.007, 0.144, 0.009, 0.016, 0.014);
  for (const s of [1, -1]) b.box(s * 0.12, 0.0112, 0.03, 0.05, 0.0006, 0.055);
};
export function gliders(w: World, S: Shop, L: Lv, T: Train, land: Record<Exclude<Spot, 'train'>, Landing>) {
  const mk = () => free(part(L, 0, -5, 0, balsa)),
    rested: THREE.Object3D[] = [];
  const set = (g: THREE.Object3D, k: Spot) => {
    g.visible = true;
    if (k === 'train') return T.load(g);
    const q = land[k];
    g.position.set(...q.p);
    g.rotation.set(q.pitch ?? 0, q.yaw, q.roll ?? 0, 'YXZ');
  };
  let fly: { g: THREE.Object3D; k: Spot; t: number; T: number; c: THREE.CatmullRomCurve3; done: () => void } | null = null;
  const a = V(),
    q = V(),
    z = V();
  tick(w, S, (dt) => {
    if (!fly) return;
    const f = fly;
    f.t += dt;
    const k = clamp(f.t / f.T, 0, 1),
      u = k * (1.18 - 0.18 * k);
    f.c.getPoint(clamp(u, 0, 1), a);
    f.c.getPoint(clamp(u + 0.012, 0, 1), q);
    /* the ore car does not stand still */
    if (f.k === 'train') {
      T.bed(z);
      a.lerp(z, smooth(0.45, 1, k));
    }
    const d = q.sub(a),
      yaw = Math.atan2(d.x, d.z);
    if (d.lengthSq() > 1e-7 && k < 0.985) {
      const was = f.g.rotation.y,
        turn = Math.atan2(Math.sin(yaw - was), Math.cos(yaw - was));
      f.g.rotation.set(
        -Math.atan2(d.y, Math.hypot(d.x, d.z)),
        was + turn * Math.min(1, dt * 14),
        clamp(-turn * 7, -0.9, 0.9) * (1 - smooth(0.85, 1, k)),
        'YXZ',
      );
    }
    f.g.position.copy(a);
    if (k >= 1) {
      fly = null;
      set(f.g, f.k);
      A.sfx('click', { p: L.localToWorld(a.clone()), v: 0.2, r: 1.4 });
      f.done();
    }
  });
  return {
    /** lay out what has come down on other days */
    lie(ks: Spot[]) {
      for (const g of rested.splice(0)) g.removeFromParent();
      T.load(null);
      for (const k of ks) {
        const g = mk();
        rested.push(g);
        set(g, k);
      }
    },
    /** throw one from there, in the shop's own coordinates. Resolves when it has come down */
    toss(from: THREE.Vector3, yaw: number, k: Spot) {
      return new Promise<void>((done) => {
        const g = mk();
        rested.push(g);
        const e = k === 'train' ? T.bed(z) && z.clone() : V(...land[k].p);
        const end = e || z.clone(),
          dir = V(Math.sin(yaw), 0, Math.cos(yaw)),
          in_ = (p: THREE.Vector3) => V(clamp(p.x, -3.1, 3.1), clamp(p.y, 0.9, 2.05), clamp(p.z, -7.9, -0.9)),
          pts = [
            from.clone(),
            in_(
              from
                .clone()
                .addScaledVector(dir, 1.5)
                .add(V(0, 0.5, 0)),
            ),
          ];
        /* once round the middle of the room, higher than anybody's head, and then down */
        const c = V(0.2, 1.95, -4.2),
          a0 = Math.atan2(pts[1].x - c.x, pts[1].z - c.z),
          s = Math.sin(yaw - a0) > 0 ? 1 : -1;
        for (let i = 1; i <= 5; i++) {
          const an = a0 + s * i * 1.05;
          pts.push(V(c.x + Math.sin(an) * 2.35, 1.9 + 0.16 * Math.sin(i * 1.9), c.z + Math.cos(an) * 2.5));
        }
        const l = pts[pts.length - 1].clone().lerp(end, 0.6);
        l.y = Math.max(end.y + 0.28, 1.5);
        if (end.y > 2) l.y = 2.1;
        pts.push(l, end);
        g.position.copy(from);
        g.rotation.set(0, yaw, 0, 'YXZ');
        fly = { g, k, t: 0, T: 5.6, c: new THREE.CatmullRomCurve3(pts, false, 'centripetal'), done };
        snd('glide', L.localToWorld(from.clone()), 0.9);
      });
    },
    balsa,
  };
}
// ---- on the walls
/** a kite: its corners as seen from the front, a cross of sticks, a tail with bows. `skin` paints one field after the other */
function kite(b: Builder, pts: [number, number][], skin: string[], tail: [number, number, number], col: string) {
  const n = pts.length;
  b.use(M.cloth());
  for (let i = 0; i < n; i++) {
    const p = pts[i],
      q = pts[(i + 1) % n];
    b.col(skin[i % skin.length]);
    b.quad([0, 0, 0.034], [p[0], p[1], 0.004], [(q[0] + p[0]) / 2, (q[1] + p[1]) / 2, 0.004], [q[0], q[1], 0.004]);
  }
  b.use(M.wood(), '#c89a5a');
  for (let i = 0; i < n / 2; i++) {
    const p = pts[i],
      q = pts[((i + n / 2) % n) | 0];
    b.bar(p[0], p[1], 0.003, q[0], q[1], 0.003, 0.004, 4);
  }
  const [x, y, len] = tail,
    at = (t: number): [number, number] => [x + 0.09 * Math.sin(t * 7) * t + t * 0.12, y - t * len];
  b.use(M.cloth(), '#e8dcc0');
  b.surf(1, 16, (u, v) => {
    const [a, c] = at(v);
    return [a + (u - 0.5) * 0.008, c, 0.01];
  });
  for (let i = 1; i < 6; i++) {
    const [a, c] = at(i / 5.4);
    b.col(i % 2 ? col : '#f0e4c8');
    for (const s of [1, -1]) b.quad([a, c, 0.013], [a + s * 0.045, c - 0.02 * s, 0.013], [a + s * 0.045, c + 0.026, 0.013], [a, c + 0.004, 0.013]);
    for (const s of [1, -1]) b.quad([a, c + 0.004, 0.013], [a + s * 0.045, c + 0.026, 0.013], [a + s * 0.045, c - 0.02 * s, 0.013], [a, c, 0.013]);
  }
}
/** a wall of kites, facing +z, its lower left corner at the origin; about 4.8 wide and 1.1 high */
export function kites(b: Builder) {
  const D = (k: number, l = 1.35): [number, number][] => [
    [0, 0.36 * k],
    [-0.27 * k, 0.08 * k],
    [0, -0.36 * k * l],
    [0.27 * k, 0.08 * k],
  ];
  const put = (x: number, y: number, a: number, s: number, f: () => void, z = 0) => {
    b.push().t(x, y, z).rz(a).s(s);
    f();
    b.pop();
  };
  put(0.4, 0.7, 0.12, 1.22, () => kite(b, D(1), ['#c8322a', '#e8b84a', '#e8b84a', '#c8322a'], [0, -0.48, 0.44], '#c8322a'));
  put(0.98, 0.94, -0.42, 0.62, () => kite(b, D(1), ['#e8e0cc', '#7a3a6a', '#e8e0cc', '#7a3a6a'], [0, -0.48, 0.5], '#7a3a6a'), 0.045);
  put(1.36, 0.58, -0.1, 1.12, () => kite(b, D(0.95), ['#2f6a8a', '#e8e0cc', '#2f6a8a', '#e8e0cc'], [0, -0.45, 0.42], '#2f6a8a'));
  /* one that is a loon */
  put(2.16, 0.8, 0.05, 1.16, () => {
    kite(
      b,
      [
        [0, 0.2],
        [-0.16, 0.12],
        [-0.6, 0.2],
        [-0.34, -0.04],
        [0, -0.36],
        [0.34, -0.04],
        [0.6, 0.2],
        [0.16, 0.12],
      ],
      ['#1c1e22', '#1c1e22', '#2a2d32', '#e8ece8', '#e8ece8', '#2a2d32', '#1c1e22', '#1c1e22'],
      [0, -0.34, 0.5],
      '#e8ece8',
    );
    b.use(M.cloth(), '#1c1e22');
    b.box(0, 0.19, 0.018, 0.1, 0.12, 0.02, { r: 0.008 });
    b.use(M.paint(), '#c8281e');
    for (const s of [1, -1]) b.sphere(s * 0.026, 0.262, 0.03, 0.012, 0.012, 0.006, 8, 6);
    b.use(M.dark(), '#101010');
    b.prism(
      [
        [-0.018, 0.305],
        [0.018, 0.305],
        [0, 0.37],
      ],
      0.016,
      0.03,
    );
  });
  /* one that is dinner */
  put(
    2.86,
    0.34,
    0.2,
    0.86,
    () => {
      kite(
        b,
        [
          [-0.52, 0],
          [-0.16, -0.17],
          [0.2, -0.09],
          [0.52, -0.21],
          [0.4, 0],
          [0.52, 0.21],
          [0.2, 0.09],
          [-0.16, 0.17],
        ],
        ['#c8d4d0', '#dfe6e0', '#5f8a86', '#4a746f', '#4a746f', '#5f8a86', '#3f6a66', '#4f7f7a'],
        [0.44, 0, 0.42],
        '#4a746f',
      );
      b.use(M.paint(), '#f4f0e0');
      b.sphere(-0.36, 0.03, 0.016, 0.034, 0.034, 0.008, 12, 6);
      b.use(M.dark(), '#101010');
      b.sphere(-0.365, 0.03, 0.022, 0.016, 0.016, 0.006, 10, 6);
    },
    0.04,
  );
  put(3.3, 0.76, -0.14, 1.2, () => kite(b, D(1), ['#e8742a', '#f0d8a0', '#e8742a', '#8a2a24'], [0, -0.48, 0.42], '#e8742a'));
  /* and one somebody made from last week's paper */
  put(3.84, 0.44, 0.24, 0.92, () => news(b), 0.045);
  /* a box kite, seen from below */
  put(4.42, 0.72, 0.3, 1.2, () => {
    b.use(M.wood(), '#c89a5a');
    for (const [a, c] of [
      [-0.12, 0.02],
      [0.12, 0.02],
      [-0.12, 0.2],
      [0.12, 0.2],
    ])
      b.bar(a, -0.32, c, a, 0.32, c, 0.005, 4);
    b.use(M.cloth());
    for (const y of [-0.3, 0.12]) {
      b.col(y < 0 ? '#3a6a4a' : '#e8b84a');
      for (const c of [0.2, 0.02]) b.box(0, y, c, 0.24, 0.18, 0.002);
      b.col(y < 0 ? '#2f5a3e' : '#d8a43a');
      for (const a of [-0.12, 0.12]) b.box(a, y, 0.11, 0.002, 0.18, 0.18);
    }
  });
}
/** newsprint, flour paste, two sticks and a tail of headlines */
function news(b: Builder) {
  const pts: [number, number][] = [
    [0, 0.36],
    [-0.28, 0.08],
    [0, -0.48],
    [0.28, 0.08],
  ];
  kite(b, pts, ['#e2dcc8', '#d8d1ba', '#e2dcc8', '#d2cab2'], [0, -0.48, 0.5], '#d2cab2');
  /* columns of type, as one sees them from two steps away */
  b.use(M.matte(), '#6a665c');
  for (let i = 0; i < 9; i++) {
    const y = 0.2 - i * 0.055,
      half = (y > 0.08 ? (0.36 - y) / 0.28 : (y + 0.48) / 0.56) * 0.28 - 0.03;
    for (const s of [1, -1]) {
      const x = (s * (half + 0.02)) / 2,
        f = (q: number) => 0.034 * (1 - Math.min(1, Math.abs(q) / (half + 0.03))) + 0.0055;
      if (half < 0.05) continue;
      b.quad(
        [x - half / 2 + 0.012, y, f(x - half / 2)],
        [x + half / 2 - 0.012, y, f(x + half / 2)],
        [x + half / 2 - 0.012, y + 0.018, f(x + half / 2)],
        [x - half / 2 + 0.012, y + 0.018, f(x - half / 2)],
      );
    }
  }
}
/** a face to wear on Friday: half an egg with a picture on it */
export function mask(b: Builder, P: Sheet, n: string, x: number, y: number, z: number, k = 1, ears?: string) {
  const [u0, v0, u1, v1] = P.uv('mask ' + n),
    W = 0.092 * k,
    H = 0.112 * k,
    N = 8,
    ix: number[][] = [];
  b.push().t(x, y, z);
  b.use(P.m);
  b.pic(0, 0, 0, 0, 0);
  for (let j = 0; j <= N; j++) {
    ix.push([]);
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        v = j / N,
        a = (u - 0.5) * PI * 0.94,
        c = (v - 0.5) * PI * 0.94,
        nx = Math.sin(a) * Math.cos(c),
        ny = Math.sin(c),
        nz = Math.cos(a) * Math.cos(c);
      ix[j].push(b.v(nx * W, ny * H, nz * 0.055 * k, nx, ny, nz, u0 + (u1 - u0) * u, v0 + (v1 - v0) * v));
    }
  }
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      b.tri(ix[j][i], ix[j][i + 1], ix[j + 1][i + 1]);
      b.tri(ix[j][i], ix[j + 1][i + 1], ix[j + 1][i]);
    }
  if (ears) {
    b.use(M.paint(), ears);
    for (const s of [1, -1]) {
      b.push()
        .t(s * W * 0.62, H * 0.78, 0.012)
        .rz(-s * 0.35);
      b.cyl(0, 0, 0, 0.026 * k, 0.004, 0.055 * k, 8);
      b.pop();
    }
  }
  b.pop();
}
/** a flying boat of balsa and tissue, a meter and a half from tip to tip, turning on its thread */
export function flyer(w: World, S: Shop, L: Lv, x: number, y: number, z: number) {
  const g = free(
    part(L, x, y, z, (b) => {
      b.use(M.cloth(), '#e8d8b0');
      b.surf(
        8,
        9,
        (u, v) => {
          const a = u * TAU,
            r = 0.062 * Math.pow(Math.sin(clamp(v * 1.06 + 0.04, 0, 1) * PI), 0.62) * (v > 0.55 ? 1 - (v - 0.55) * 1.35 : 1) + 0.004;
          return [Math.sin(a) * r * 0.8, Math.cos(a) * r - (Math.cos(a) < 0 ? 0.014 : 0), 0.38 - v * 0.86];
        },
        { closed: true, flip: true },
      );
      b.col('#c8402e');
      const wing = (Y: number, W: number, z0: number, c: number, c1 = '#c8402e') => {
        b.col('#e8d8b0');
        b.box(0, Y, z0, W, 0.008, c, { r: 0.003 });
        b.col(c1);
        for (const s of [1, -1]) b.box(s * (W / 2 - 0.1), Y + 0.0045, z0, 0.12, 0.004, c * 0.98);
      };
      wing(0.13, 1.5, 0.1, 0.2);
      wing(0.02, -0.42 + 1.5, 0.1, 0.16);
      wing(0.1, 0.44, -0.42, 0.1);
      b.col('#c8402e');
      b.box(0, 0.05, -0.42, 0.008, 0.15, 0.1, { r: 0.003 });
      b.use(M.wood(), '#a8743e');
      for (const s of [1, -1]) {
        for (const q of [0.24, 0.48]) b.bar(s * q, 0.02, 0.1, s * q * 1.05, 0.13, 0.1, 0.004, 4);
        b.cyl(s * 0.5, -0.05, 0.1, 0.02, 0.026, 0.05, 8);
      }
      b.bar(0, 0.05, 0.1, 0, 0.13, 0.1, 0.012, 5);
      b.use(M.dark(), '#1c1a18');
      b.cyl(0, 0.13, 0.12, 0.024, 0.024, 0.05, 10);
      b.bar(-0.1, 0.155, 0.17, 0.1, 0.155, 0.17, 0.005, 4);
      b.bar(0, 0.13, 0.1, 0, 0.9, 0.1, 0.0012, 3);
    }),
  );
  tick(w, S, (_, t) => {
    g.rotation.y = 0.8 + 0.7 * Math.sin(t * 0.13) + 0.12 * Math.sin(t * 0.41);
    g.rotation.z = 0.04 * Math.sin(t * 0.5);
  });
  return g;
}
