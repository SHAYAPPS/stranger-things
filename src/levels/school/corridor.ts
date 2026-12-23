// The corridor: lockers, a fountain, a porcupine, twenty coat hooks and nineteen coats.
import * as THREE from 'three';
import type { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { damp, PI, rng, TAU } from '../../core/util';
import * as N from '../../kit/int';
import { bench } from '../../kit/ext';
import type { Skin } from './shell';
import { SelfDoor } from './shell';
import { type Ctx, H, N0, W0 } from './plan';
import { FOUR } from './pupils';
import * as T from './stuff';
export const tileM = () => mat('tile', { rough: 0.75, env: 0.8, bump: 0.7, key: 'school-tile' }),
  wallM = () => mat('plaster', { bump: 0.4, key: 'school-wall' });
export const CORR: Skin = {
  c: '#e9dfc4',
  get m() {
    return wallM();
  },
  low: '#86ab9a',
  get lm() {
    return tileM();
  },
  lh: 1.32,
  cap: '#355449',
  base: '#26332e',
};
/** the five lockers that are real: four for the time between lessons, and number 36 */
const HOLLOW = [2, 6, 11, 15, 22];
/** a door that is painted shut, as far as anybody here is concerned: leaf, frame, a pane if there is one, and its sign */
export function shutDoor(c: Ctx, b: Builder, x: number, z: number, yaw: number, id: string, o: { col?: string; pane?: string; W?: number } = {}) {
  const W = o.W ?? 0.92;
  T.at(b, x, 0, z, yaw, () => {
    b.use(T.pnt(), '#d8ceb4');
    b.box(0, 2.1, 0.012, W + 0.18, 0.09, 0.03);
    for (const s of [1, -1]) b.box(s * (W / 2 + 0.045), 0, 0.012, 0.09, 2.1, 0.03);
    b.use(T.wd(), o.col || '#b57f48');
    b.box(0, 0.01, 0.002, W, 2.09, 0.03, { rot: true });
    b.use(T.pnt(), '#3a342c');
    b.box(0, 0.04, 0.018, W - 0.06, 0.22, 0.004);
    b.use(o.pane ? glow(o.pane, 0.5) : T.blk(), o.pane ? '#ffffff' : '#1a2220');
    if (o.pane) b.pic(W * 0.27, 1.5, 0.0185, 0.16, 0.6);
    else b.box(W * 0.27, 1.2, 0.016, 0.16, 0.6, 0.004);
    b.use(T.chr(), '#c9b27a');
    b.sphere(W * 0.42, 1, 0.055, 0.028, 0.028, 0.028, 10, 7);
    c.art.hang(b, id, -W * 0.1, 1.62, 0.02, 0.4);
  });
}
/** an oak door of 1952 with a long pane beside the handle, its number and its sign */
export const schoolDoor =
  (c: Ctx, id: string, o: { col?: string; pane?: boolean } = {}) =>
  (b: Builder, W: number, Hh: number) => {
    b.use(T.wd(), o.col || '#c08a50');
    const w = 0.17,
      x = W * 0.79;
    if (o.pane === false) b.box(W / 2, 0.01, 0, W, Hh - 0.02, 0.042, { rot: true });
    else {
      b.box((x - w / 2) / 2, 0.01, 0, x - w / 2, Hh - 0.02, 0.042, { rot: true });
      b.box((x + w / 2 + W) / 2, 0.01, 0, W - x - w / 2, Hh - 0.02, 0.042, { rot: true });
      b.box(x, 0.01, 0, w, 1.14, 0.042, { rot: true });
      b.box(x, 1.78, 0, w, Hh - 1.79, 0.042, { rot: true });
      b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.22, env: 2, side: THREE.DoubleSide, key: 'wireglass' }), '#b4c8be');
      b.pic(x, 1.465, 0, w, 0.63);
    }
    b.use(T.pnt(), '#4a4438');
    for (const s of [1, -1]) b.box(W / 2, 0.03, s * 0.022, W - 0.06, 0.24, 0.004);
    b.col('#c9b27a');
    for (const s of [1, -1]) {
      b.sphere(W * 0.93, 1, s * 0.055, 0.027, 0.027, 0.027, 9, 6);
      b.box(W * 0.93, 0.93, s * 0.023, 0.05, 0.16, 0.006);
    }
    c.art.hang(b, id, W * 0.38, 1.62, 0.0225, 0.4);
    b.push()
      .t(W * 0.38, 1.62, -0.0225)
      .ry(PI);
    c.art.hang(b, id, 0, 0, 0, 0.4);
    b.pop();
  };
const COATS = ['#8c2f2a', '#2f4f6e', '#c8953a', '#3f5f48', '#6a4a6e', '#a85a34', '#28384a', '#7a7a5a', '#b8504a', '#3a6a70'];
export function corridor(c: Ctx) {
  const { w, art, mon } = c;
  // ---- what stands in it all the time
  c.area(
    'corridor',
    (p) => p.z > N0 - 6.5 && p.z < 8.4 && p.x < 32,
    (b) => {
      b.cast = false;
      const r = rng(52);
      /* lockers 14 to 36, and 37 to 45 by the stairs */
      T.at(b, -17.35, 0, N0, 0, () => {
        T.lockers(b, 23, {
          open: mon ? {} : { 8: 0.5 },
          hollow: HOLLOW,
          number: (i, x) => art.hang(b, 'l' + (14 + i), x, 1.31, 0.364, 0.055, 0.033),
        });
        art.hang(b, 'dezlock', 21 * 0.3 - 0.02, 1.08, 0.366, 0.15);
        /* what children keep */
        HOLLOW.slice(0, 4).forEach((i, k) => {
          const x = i * 0.3;
          b.push()
            .t(x + 0.01, 1.2, 0.03)
            .s(0.72);
          T.coat(b, ['#7a3a2a', '#28465e', '#5a4a6a', '#8a6a2a'][k], { L: 1.0, W: 0.16, seed: 30 + k });
          b.pop();
          b.push().t(x, 1.262, 0.16);
          T.row(b, -0.12, 0.06 - (k % 2) * 0.05, 0, 0, 40 + k, { h: 0.24, d: 0.16 });
          b.pop();
          b.use(T.pnt(), ['#c8a878', '#c8503a', '#3f7a74', '#d8b04a'][k]);
          b.box(x + 0.02, 0.145, 0.18, 0.2, 0.11, 0.2, { r: 0.02 });
          art.hang(b, ['draw1', 'n:k-paul', 'street2', 'cup87'][k], x + 0.01, 1.52, 0.026, 0.2);
        });
        /* number 36. Nothing but a letter and an apple */
        const X = 22 * 0.3;
        art.hang(b, 'note36', X, 1.06, 0.026, 0.23);
        b.use(T.pnt(), '#4a2c1c');
        b.sphere(X + 0.05, 1.276, 0.17, 0.017, 0.015, 0.017, 8, 6);
        b.bar(X + 0.05, 1.288, 0.17, X + 0.055, 1.306, 0.17, 0.0018, 4);
      });
      T.at(b, -17.35, 0, N0, 0, () => art.hang(b, 'pennant', 14 * 0.3, 1.18, 0.366, 0.24));
      b.solid(-17.35 + 11 * 0.3, 0, N0 + 0.18, 23 * 0.3, 1.72, 0.36);
      T.at(b, 2.05, 0, N0, 0, () => T.lockers(b, 9, { number: (i, x) => art.hang(b, 'l' + (37 + i), x, 1.31, 0.364, 0.055, 0.033) }));
      b.solid(2.05 + 1.2, 0, N0 + 0.18, 2.7, 1.72, 0.36);
      /* on top of them: what does not fit in them */
      b.use(T.wd(), '#7a4a2a');
      b.push()
        .t(-13.4, 1.86, N0 + 0.2)
        .rz(PI / 2 - 0.02);
      b.cyl(0, 0, 0, 0.028, 0.04, 1.35, 10);
      b.pop();
      b.use(T.blk(), '#1c1a18');
      T.at(b, 3.1, 1.76, N0 + 0.2, 0.1, () => {
        b.box(0, 0, 0, 0.72, 0.2, 0.26, { r: 0.05 });
        b.col('#c0b89a');
        b.box(0, 0.09, 0.131, 0.66, 0.012, 0.004);
      });
      /* the fountain, and what is said about it */
      T.at(b, -7.75, 0, N0, 0, () => {
        b.use(T.china(), '#e6e6dc');
        b.box(0, 0.62, 0.17, 0.4, 0.17, 0.34, { r: 0.05 });
        b.box(0, 0.42, 0.12, 0.26, 0.24, 0.22, { r: 0.05 });
        b.box(0, 0.75, 0.03, 0.4, 0.2, 0.05, { r: 0.02 });
        b.use(T.pnt(), '#b9c4bc');
        b.push().t(0, 0.792, 0.18);
        b.surf(14, 4, (u, v) => [Math.sin(u * TAU) * 0.15 * (1 - v), -0.05 * Math.sin((v * PI) / 2), Math.cos(u * TAU) * 0.12 * (1 - v)], {
          closed: true,
        });
        b.pop();
        b.use(T.chr(), '#d0d0c8');
        b.tube(
          [
            [-0.12, 0.79, 0.08],
            [-0.12, 0.86, 0.1],
            [-0.1, 0.875, 0.14],
          ],
          0.012,
          7,
        );
        b.cyl(0.13, 0.8, 0.09, 0.02, 0.024, 0.03, 10);
        b.cyl(0, 0.775, 0.18, 0.018, 0.018, 0.004, 10);
        b.bar(0.05, 0.42, 0.1, 0.05, 0.1, 0.02, 0.018, 7);
        art.hang(b, 'fount', 0, 1.36, 0.011, 0.36);
        b.solid(0, 0, 0.17, 0.42, 0.95, 0.36);
      });
      /* Mr. Uusitalo lives here */
      shutDoor(c, b, -9.35, N0, 0, 'd-broom', { col: '#8f9a8c' });
      T.at(b, -8.55, 0, N0 + 0.26, 0.4, () => {
        b.use(T.pnt(), '#c8a03a');
        b.cyl(0, 0, 0, 0.13, 0.155, 0.27, 14);
        b.use(T.wd(), '#c8a878');
        b.bar(0.05, 0.1, 0, 0.12, 1.42, -0.2, 0.012, 6);
        b.use(T.cloth(), '#b0a890');
        b.sphere(0.03, 0.27, 0.02, 0.1, 0.05, 0.1, 9, 6);
      });
      // ---- Herb and his cups
      trophies(c, b);
      // ---- up there, high school
      T.at(b, 0.3, 0, N0 - 0.35, 0, () => {
        b.use(T.chr(), '#c8c4b4');
        for (const s of [1, -1]) b.cyl(s * 1.2, 0, 0, 0.09, 0.02, 0.9, 10);
        b.tube(
          Array.from({ length: 13 }, (_, i) => [-1.2 + i * 0.2, 0.86 - 0.16 * Math.sin((i / 12) * PI), 0]),
          0.011,
          5,
        );
        art.hang(b, 'd-up', 0, 0.69, 0.016, 0.52);
        b.push().ry(PI);
        art.hang(b, 'blank', 0, 0.69, -0.012, 0.52, 0.145);
        b.pop();
      });
      // ---- paper: what the first grade has seen this fall
      b.use(mat('kraft', { rough: 1, key: 'cork' }), '#d8b078');
      b.box(-6.15, 0.98, -0.02, 1.9, 1.1, 0.03);
      b.use(T.pnt(), '#7a5a34');
      for (const [x, y, W, h] of [
        [-6.15, 0.94, 2.0, 0.05],
        [-6.15, 2.06, 2.0, 0.05],
        [-7.12, 0.94, 0.05, 1.17],
        [-5.18, 0.94, 0.05, 1.17],
      ])
        b.box(x, y, -0.026, W, h, 0.045);
      T.at(b, -6.15, 0, -0.037, PI, () => {
        art.hang(b, 'leafs', 0, 1.9, 0, 0.95);
        for (let i = 0; i < 17; i++) {
          b.push()
            .t(-0.8 + (i % 6) * 0.32 + r.r(-0.05, 0.05), 1.68 - Math.floor(i / 6) * 0.25 + r.r(-0.04, 0.04), 0.002 + i * 0.0006)
            .rz(r.r(-0.5, 0.5));
          art.hang(b, i < 6 ? 'leaf' + i : 'plain' + (i % 4), 0, 0, 0, i < 6 ? 0.25 : 0.19);
          b.pop();
        }
        /* one has come down */
        art.lay(b, 'leaf4', 0.75, 0.006 - 0, 0.32, 0.22, 0.8);
      });
      shutDoor(c, b, -8.05, 0, PI, 'd-music', { col: '#b57f48' });
      hooks(c, b);
      // ---- the east end
      shutDoor(c, b, 5.55, 0, PI, 'd-teach', { col: '#b57f48' });
      T.at(b, 0, 0, -0.008, PI, () => {
        /* the banner hangs on five strips of tape, and has done since Friday */
        const u = art.uv('pep');
        b.use(art.paper);
        const W = 4.5,
          h = 0.77;
        b.push().t(-8.75, 2.36, 0);
        b.surf(
          24,
          2,
          (a, q) => {
            const sag = Math.abs(Math.sin(a * PI * 4)) * 0.035;
            return [(a - 0.5) * W, h / 2 - q * h - 0.02 + sag * (1 - q * 0.6), 0.015 + 0.02 * (1 - Math.abs(Math.sin(a * PI * 4))) * q];
          },
          { flip: false },
        );
        b.pop();
        /* the picture on it: the grid runs left to right and top to bottom */
        const g = b.g.u,
          n = 25 * 3 * 2,
          o = g.length - n;
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < 25; i++) {
            g[o + (j * 25 + i) * 2] = u[0] + ((u[2] - u[0]) * i) / 24;
            g[o + (j * 25 + i) * 2 + 1] = u[3] - ((u[3] - u[1]) * j) / 2;
          }
        art.hang(b, 'menu', -7, 1.42, 0.006, 0.3);
        art.hang(b, 'fire', -11.3, 1.62, 0.006, 0.42);
      });
      T.at(b, 8.85, 0, -0.3, PI, () => {
        b.use(T.wd(), '#a87444');
        b.box(0, 0.41, 0, 2, 0.04, 0.34, { r: 0.012 });
        b.use(T.pnt(), '#4a5a54');
        for (const s of [1, -1]) {
          b.box(s * 0.8, 0, 0, 0.05, 0.41, 0.3);
          b.box(s * 0.8, 0, 0, 0.3, 0.03, 0.32);
        }
        b.solid(0, 0, 0, 2, 0.46, 0.34, { nocam: true });
        /* a trombone case, one mitten, a library book three weeks late */
        b.use(T.blk(), '#241f1c');
        b.box(-0.45, 0.45, 0, 0.78, 0.13, 0.24, { r: 0.05 });
        b.push().t(0.52, 0.45, 0.04).ry(0.7);
        T.mitten(b, '#b8402f', '#e8e0cc');
        b.pop();
        b.use(T.pnt(), '#2f5a5a');
        b.push().t(0.78, 0.45, -0.02).ry(0.3);
        b.box(0, 0, 0, 0.15, 0.03, 0.21);
        b.pop();
      });
      /* the lost ones, in a tomato crate by the office */
      T.at(b, 5.18, 0, N0 + 0.2, 0, () => {
        N.crate(b, 0, 0, 0, 0, 0.42, 0.34);
        for (let i = 0; i < 13; i++) {
          b.push()
            .t(r.r(-0.13, 0.13), 0.29 + r.r(0, 0.07), r.r(-0.13, 0.13))
            .ry(r() * TAU)
            .rx(r.r(-0.6, 0.6));
          T.mitten(b, COATS[i % 10], ['#e8e0cc', '#2a2a2a', '#c8a03a'][i % 3], 0.95);
          b.pop();
        }
        b.solid(0, 0, 0, 0.44, 0.5, 0.44, { nocam: true });
        art.hang(b, 'mitts', 0, 0.68, -0.188, 0.42);
      });
      // ---- clocks do not agree
      T.at(b, W0 + 0.004, 2.62, -1.6, PI / 2, () => {
        art.hang(b, 'clock', 0, 0, 0.027, 0.36);
        T.hands(b, 9, 7, 0.18);
      });
      T.at(b, 4.98, 2.5, N0 + 0.004, 0, () => {
        art.hang(b, 'clock', 0, 0, 0.027, 0.3);
        T.hands(b, 9, 4, 0.15);
      });
      for (const [x, yaw] of [
        [-12, PI],
        [1.75, 0],
      ] as const)
        T.at(b, x, 2.35, yaw ? -0.002 : N0 + 0.002, yaw, () => T.speaker(b));
      /* ways out */
      for (const [x, yaw] of [
        [W0 + 0.02, PI / 2],
        [11.98, -PI / 2],
      ] as const) {
        const lit = art.lit(1.25);
        T.at(b, x, 2.62 - (yaw > 0 ? 0.31 : -0.1), -1.6, yaw, () => {
          b.use(T.pnt(), '#3a342c');
          b.box(0, -0.075, 0.03, 0.36, 0.15, 0.06, { r: 0.008 });
          art.hang(b, 'exit', 0, 0, 0.0615, 0.33, 0.125, lit);
        });
      }
      /* the way to the gym */
      gymDoors(c, b);
    },
  );
  // ---- lamps: one of them is not well
  const well = T.tubeGlow(),
    ill = glow('#e4f4e8', 2.6);
  const at = [-15.6, -11.2, -6.8, -2.4, 2, 6.4, 10.6];
  c.area(
    'corridor',
    (p) => p.z > N0 - 6.5 && p.z < 8.4 && p.x < 32,
    (b) => {
      b.cast = false;
      at.forEach((x, i) => T.at(b, x, H, -1.6, 0, () => T.tubeLamp(b, 1.24, i === 1 ? ill : well)));
    },
  );
  const bad = { isMesh: true, material: ill } as unknown as THREE.Mesh;
  at.forEach((x, i) =>
    w.light(x, H - 0.28, -1.6, '#dcefe0', 9, 6.5, { tag: 'corridor', fl: i === 1 ? 'dying' : undefined, mesh: i === 1 ? bad : undefined }),
  );
  c.doors.six = new SelfDoor(w, -9.8, 0, 0.08, PI, { paint: schoolDoor(c, 'd-six'), w: 0.95, h: 2.09, dir: 1 });
  c.doors.four = new SelfDoor(w, 3.3, 0, 0.08, PI, { paint: schoolDoor(c, 'd-four'), w: 0.95, h: 2.09, dir: 1 });
  c.doors.office = new SelfDoor(w, 6.1, 0, N0 - 0.08, 0, { paint: schoolDoor(c, 'd-office'), w: 0.95, h: 2.09, dir: 1 });
  return bits(c);
}
/** what moves: five locker doors, the water, and now and then a quill */
function bits(c: Ctx) {
  const { w, art } = c,
    seen = () => c.areas.corridor![0].g.visible,
    doors: Record<number, T.LockerDoor> = {};
  for (const i of HOLLOW)
    doors[14 + i] = new T.LockerDoor(w, i, -17.35 + i * 0.3, N0 + 0.342, (b) =>
      i === 22
        ? (art.hang(b, 'l36', 0, 1.31, 0.022, 0.055, 0.033), art.hang(b, 'l36x', 0, 1.1, 0.0225, 0.2))
        : art.hang(b, 'l' + (14 + i), 0, 1.31, 0.022, 0.055, 0.033),
    );
  w.ups.push(() => {
    const on = seen();
    for (const k in doors) doors[k].g.visible = on;
  });
  // ---- the fountain
  const n = 30,
    drops = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(0.0105, 1),
      mat(null, { rough: 0.04, transparent: true, opacity: 0.62, env: 2.4, key: 'school-water' }),
      n,
    ),
    wet = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5),
      mat(null, { rough: 0.05, transparent: true, opacity: 0.4, env: 2, key: 'school-wet' }),
    ),
    O = new THREE.Vector3(-7.85, 0.875, N0 + 0.14),
    M = new THREE.Matrix4(),
    q0 = new THREE.Quaternion(),
    pos = new THREE.Vector3(),
    sc = new THREE.Vector3();
  drops.frustumCulled = false;
  drops.visible = wet.visible = false;
  wet.position.set(O.x + 0.2, 0.004, 0);
  (wet.material as THREE.MeshStandardMaterial).color.set('#3f4c48');
  w.scene.add(drops, wet);
  let flow = 0,
    want = 0,
    lean = 0,
    trail = 0;
  w.ups.push((dt, t) => {
    const on = seen();
    flow = damp(flow, want, want ? 7 : 11, dt);
    drops.visible = on && flow > 0.02;
    wet.visible = on && trail > 0.02;
    if (lean > 0.6 && want) trail = Math.min(1, trail + dt * 0.3);
    if (wet.visible) {
      const z0 = O.z + 0.62;
      wet.position.z = z0;
      wet.scale.set(0.05 + 0.035 * Math.sin(t * 0.7) * (1 - trail) + 0.05 * trail, 1, (-0.03 - z0) * trail);
    }
    if (!drops.visible) return;
    for (let i = 0; i < n; i++) {
      const vy = 0.95 * Math.sqrt(flow),
        az = 7.2 * lean * lean,
        /* until it meets the bowl, the lip or the floor */ over = 0.5 * az * 0.05 > 0.12,
        T1 = (vy + Math.sqrt(vy * vy + 19.6 * (over ? O.y - 0.01 : 0.1))) / 9.8,
        s = ((i + t * 11) % n) / n,
        q = s * T1;
      pos.set(
        O.x + 0.42 * q + 0.004 * Math.sin(i * 7 + t * 9),
        O.y + vy * q - 4.9 * q * q,
        O.z + 0.12 * q + 0.5 * az * q * q + 0.004 * Math.cos(i * 5 + t * 8),
      );
      const g = flow * (0.75 + 0.5 * Math.abs(Math.sin(i * 3.3)));
      M.compose(pos, q0, sc.set(g, g * 1.5, g));
      drops.setMatrixAt(i, M);
    }
    drops.instanceMatrix.needsUpdate = true;
  });
  // ---- Herb lets go of one now and then
  const quills = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0045, 0.0012, 0.11, 4), mat(null, { rough: 0.8, key: 'quill' }), 12),
    fall: { t: number; x: number; a: number }[] = [];
  quills.count = 0;
  quills.frustumCulled = false;
  w.scene.add(quills);
  w.ups.push((dt) => {
    quills.visible = seen() && fall.length > 0;
    if (!quills.visible) return;
    let on = false;
    fall.forEach((f, i) => {
      if (f.t > 1) return;
      on = true;
      f.t += dt;
      const h = Math.max(0.006, 0.34 - 2.2 * f.t * f.t),
        k = Math.min(1, (0.34 - h) / 0.334);
      M.makeRotationFromEuler(new THREE.Euler(0, f.a, 0.6 + k * (PI / 2 - 0.6)));
      M.setPosition(-4 + f.x, 0.72 + h, N0 - 0.1);
      quills.setMatrixAt(i, M);
      quills.setColorAt(i, new THREE.Color(i % 3 ? '#d8c8a0' : '#8a7450'));
    });
    quills.count = fall.length;
    if (on) {
      quills.instanceMatrix.needsUpdate = true;
      if (quills.instanceColor) quills.instanceColor.needsUpdate = true;
    }
  });
  return {
    /** 14 to 36; only 16, 20, 25, 29 and 36 open: lockers[36].open(), .close() */
    lockers: doors,
    fountain: {
      at: new THREE.Vector3(-7.75, 0.85, N0 + 0.2),
      /** 0: into the bowl, as water should; 1: over the edge, towards the lake */
      run(yes: boolean, k = lean) {
        want = yes ? 1 : 0;
        lean = k;
      },
    },
    porcupine: {
      at: new THREE.Vector3(-4, 1.05, N0),
      quill() {
        if (fall.length < 12) fall.push({ t: 0, x: 0.12 - ((fall.length * 0.37) % 0.5), a: fall.length * 1.9 });
        return fall.length;
      },
    },
  };
}
/** a case let into the wall, a porcupine who has seen better days, and one empty shelf that says 1987 */
function trophies(c: Ctx, b: Builder) {
  const { art } = c,
    x0 = -6,
    x1 = -2,
    y0 = 0.72,
    y1 = 2.3,
    z = N0 - 0.56;
  b.use(T.cloth(), '#2f5648');
  b.pic((x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0);
  b.use(T.wd(), '#a06a38');
  /* a hair inside the hole in the wall, which has sides of its own */
  const e = 0.004;
  b.quad([x0 + e, y0, N0], [x0 + e, y0, z], [x0 + e, y1, z], [x0 + e, y1, N0]);
  b.quad([x1 - e, y0, z], [x1 - e, y0, N0], [x1 - e, y1, N0], [x1 - e, y1, z]);
  b.quad([x0, y0 + e, N0], [x1, y0 + e, N0], [x1, y0 + e, z], [x0, y0 + e, z]);
  b.quad([x0, y1 - e, z], [x1, y1 - e, z], [x1, y1 - e, N0], [x0, y1 - e, N0]);
  /* frame and sliding panes */
  b.box((x0 + x1) / 2, y1 - 0.01, N0 + 0.02, x1 - x0 + 0.2, 0.11, 0.07, { r: 0.01 });
  b.box((x0 + x1) / 2, y0 - 0.1, N0 + 0.03, x1 - x0 + 0.2, 0.11, 0.09, { r: 0.01 });
  for (const x of [x0 - 0.05, (x0 + x1) / 2, x1 + 0.05]) b.box(x, y0, N0 + 0.015, 0.1, y1 - y0, 0.06, { r: 0.008 });
  b.use(T.clear(), '#c8dcd8');
  for (const s of [-1, 1]) b.pic((x0 + x1) / 2 + s * ((x1 - x0) / 4), (y0 + y1) / 2, N0 + 0.004 + s * 0.006, (x1 - x0) / 2, y1 - y0);
  b.solid((x0 + x1) / 2, y0, N0 - 0.04, x1 - x0, y1 - y0, 0.1);
  /* shelves left and right; the middle is his */
  b.use(T.clear(), '#d8ece4');
  for (const [a, d] of [
    [x0, -4.75],
    [-3.25, x1],
  ])
    for (const y of [1.24, 1.76]) {
      b.box((a + d) / 2, y, N0 - 0.3, d - a, 0.012, 0.42);
    }
  const S = [
    [-5.7, y0, 0],
    [-5.35, y0, 1],
    [-5.02, y0, 5],
    [-5.62, 1.252, 4],
    [-5.05, 1.252, 3],
    [-3.0, y0, 2],
    [-2.62, y0, 3],
    [-2.25, y0, 1],
    [-2.32, 1.252, 5],
  ];
  S.forEach(([x, y, k], i) => T.at(b, x, y, N0 - 0.3 + (i % 2) * 0.06, i, () => T.prize(b, k, 1 + (i % 3) * 0.12, i % 4 === 2 ? 1 : 0)));
  T.at(b, -5.33, 1.252, N0 - 0.24, 0, () => T.prize(b, 1, 1.35));
  art.hang(b, 'cup61', -5.33, 1.3, N0 - 0.1, 0.24);
  art.hang(b, 'band79', -2.98, 1.3, N0 - 0.1, 0.24);
  T.at(b, -2.98, 1.252, N0 - 0.3, 0.4, () => T.prize(b, 2, 0.9));
  /* the empty place. There is a mark on it, `trophy`: a guest sometimes stands there */
  art.hang(b, 'cup87', -2.63, 1.81, N0 - 0.12, 0.2);
  const pic = (id: string, x: number, y: number, W: number, tilt = 0) => {
    const h = W / art.ratio(id);
    b.push()
      .t(x, y + h / 2 + 0.01, N0 - 0.42)
      .rx(-0.14)
      .rz(tilt);
    b.use(T.wd(), '#3a2418');
    b.box(0, -h / 2 - 0.02, -0.012, W + 0.04, h + 0.04, 0.02);
    art.hang(b, id, 0, 0, 0, W);
    b.pop();
  };
  pic('team', -5.35, 1.772, 0.42);
  pic('first', -4.01, 1.9 - 0.02, 0.62, 0.012);
  art.hang(b, 'pennant', -3.98 - 0.52, 2.12, z + 0.01, 0.3);
  /* Herb: stuffed in 1961 by somebody's uncle */
  T.at(b, -4, y0, N0 - 0.31, 0.35, () => {
    b.use(T.wd(), '#4a2c18');
    b.box(0, 0, 0, 0.78, 0.05, 0.4, { r: 0.012 });
    b.use(T.cloth(), '#4a3826');
    b.push().t(0, 0.26, 0).rz(-0.1);
    b.sphere(0, 0, 0, 0.25, 0.17, 0.15, 14, 9);
    b.pop();
    b.sphere(0.26, 0.22, 0.02, 0.11, 0.09, 0.085, 11, 8);
    b.col('#2e2218');
    b.sphere(0.355, 0.2, 0.025, 0.045, 0.036, 0.04, 8, 6);
    for (const [x, zz] of [
      [0.13, 0.09],
      [0.13, -0.07],
      [-0.12, 0.09],
      [-0.12, -0.07],
    ])
      b.bar(x, 0.17, zz, x + 0.02, 0.05, zz + 0.02, 0.032, 6);
    b.use(T.china(), '#1a1210');
    b.sphere(0.32, 0.255, 0.075, 0.013, 0.013, 0.01, 8, 6);
    /* the other eye is a button, and not the same brown */
    b.col('#7a4a20');
    b.cyl(0.325, 0.25, -0.04, 0.015, 0.015, 0.01, 8);
    const r = rng(61);
    b.use(mat(null, { rough: 0.8, key: 'quill' }), '#d8c8a0');
    for (let i = 0; i < 190; i++) {
      const u = r.r(-1, 1),
        a = r.r(-1.35, 1.35);
      /* two bald places, where the first grade can reach when the case is dusted */
      if ((u > 0.15 && u < 0.4 && a > 0.5) || (u < -0.5 && a > 0.7)) continue;
      const q = Math.sqrt(1 - u * u * 0.96),
        x = u * 0.245,
        y = 0.27 + Math.cos(a) * 0.165 * q - u * 0.02,
        zz = Math.sin(a) * 0.145 * q,
        L = r.r(0.07, 0.13);
      b.col(i % 3 ? '#d8c8a0' : '#8a7450');
      b.bar(x, y, zz, x - L * r.r(0.5, 0.9), y + Math.cos(a) * L * 0.75, zz + Math.sin(a) * L * 0.7, 0.0035, 3);
    }
  });
  art.hang(b, 'porcupine', -4, y0 + 0.115, N0 - 0.07, 0.4);
  b.use(T.tubeGlow());
  b.push()
    .t(x0 + 0.4, y1 - 0.03, N0 - 0.08)
    .rz(-PI / 2);
  b.cyl(0, 0, 0, 0.012, 0.012, x1 - x0 - 0.8, 6);
  b.pop();
  c.w.light(-4, 2.1, N0 + 0.25, '#e8f0d8', 2.2, 2.6, { tag: 'corridor', pri: 0.8 });
}
/** names, hooks, coats, lunch, boots. The twelfth hook has a name and nothing else */
function hooks(c: Ctx, b: Builder) {
  const { art, mon } = c,
    r = rng(9);
  T.at(b, 0, 0, 0, PI, () => {
    /* seen from the corridor: Becky is on the left, Eric is on the right */
    const X = (i: number) => -1.42 + 0.335 * i - 1.05,
      W = 0.335 * 20;
    b.use(T.wd(), '#b07c46');
    b.box(X(9.5), 1.28, 0.012, W, 0.13, 0.024);
    b.box(X(9.5), 1.56, 0.13, W, 0.024, 0.26, { r: 0.006 });
    b.box(X(9.5), 0.3, 0.16, W, 0.03, 0.3, { r: 0.008 });
    b.use(T.pnt(), '#5a5246');
    for (let i = 0; i <= 5; i++) {
      b.box(X(9.5) - W / 2 + (i * W) / 5 + (i ? -0.02 : 0.02), 0, 0.15, 0.03, 0.3, 0.26);
      b.box(X(9.5) - W / 2 + (i * W) / 5 + (i ? -0.02 : 0.02), 1.44, 0.12, 0.024, 0.12, 0.22);
    }
    b.solid(X(9.5), 0, 0.15, W, 0.5, 0.32, { nocam: true });
    b.solid(X(9.5), 0.5, 0.1, W, 1.1, 0.24, { nocam: true });
    FOUR.forEach((p, i) => {
      const x = X(i),
        toby = p.id === 'toby',
        seed = i * 3 + 1;
      b.use(T.chr(), '#c9b27a');
      b.tube(
        [
          [x, 1.36, 0.024],
          [x, 1.365, 0.075],
          [x, 1.4, 0.085],
        ],
        0.0055,
        5,
      );
      b.tube(
        [
          [x, 1.32, 0.024],
          [x, 1.29, 0.06],
          [x, 1.31, 0.085],
        ],
        0.0055,
        5,
      );
      b.push().t(x, 1.505, 0.02).rz(r.r(-0.03, 0.03));
      art.hang(b, 'n:' + p.id, 0, 0, 0, 0.255);
      b.pop();
      if (toby && !mon) return;
      b.push().t(x + r.r(-0.02, 0.02), 1.325, 0.03);
      T.coat(b, toby ? '#c8402c' : COATS[(i * 7) % 10], {
        L: r.r(0.52, 0.72),
        W: r.r(0.15, 0.18),
        seed,
        hood: i % 3 === 0 ? COATS[(i * 3) % 10] : undefined,
      });
      b.pop();
      if (i % 4 === 1) {
        b.use(T.cloth(), COATS[(i * 5 + 2) % 10]);
        b.surf(3, 8, (u, v) => [x + (u - 0.5) * 0.09 + 0.02 * Math.sin(v * 5), 1.4 - v * 0.7, 0.215 + 0.012 * Math.sin(u * 9)], {});
      }
      /* the shelf */
      const y = 1.584;
      if (i % 3 === 0) {
        b.use(T.pnt(), ['#7a4a2a', '#c8503a', '#3f6a8a', '#d8a83a', '#5a7a4a'][i % 5]);
        b.box(x, y, 0.14, 0.2, 0.15, 0.1, { r: 0.012 });
        b.use(T.chr(), '#b8b4a8');
        b.box(x, y + 0.085, 0.192, 0.03, 0.03, 0.006);
        b.tube(
          [
            [x - 0.05, y + 0.15, 0.14],
            [x - 0.04, y + 0.18, 0.14],
            [x + 0.04, y + 0.18, 0.14],
            [x + 0.05, y + 0.15, 0.14],
          ],
          0.006,
          5,
        );
      } else if (i % 3 === 1) {
        b.use(T.cloth(), COATS[(i * 3 + 4) % 10]);
        b.sphere(x, y + 0.05, 0.14, 0.095, 0.075, 0.1, 10, 6);
        b.col('#e8e0cc');
        b.sphere(x, y + 0.135, 0.14, 0.03, 0.03, 0.03, 7, 5);
      } else {
        b.use(mat('kraft', { key: 'bag' }));
        b.push().t(x, y, 0.13).ry(r.r(-0.3, 0.3));
        b.box(0, 0, 0, 0.13, 0.19, 0.08);
        b.pop();
      }
      /* boots, some of them under somebody else's coat */
      if (i % 7 !== 3)
        T.at(b, x + r.r(-0.04, 0.04), i % 5 === 2 ? 0 : 0.33, i % 5 === 2 ? 0.36 : 0.16, r.r(-0.25, 0.25), () =>
          T.boots(b, ['#2a2a28', '#5a3a22', '#7a2f2a', '#28384a', '#8a7a3a'][(i * 3) % 5], 0.82),
        );
    });
  });
}
/** two doors with wire in their glass, and a gym behind them */
function gymDoors(c: Ctx, b: Builder) {
  const W = 0.95;
  T.at(b, W0 - 0.02, 0, -1.6, PI / 2, () => {
    for (const s of [1, -1]) {
      b.use(T.pnt(), '#7a8f84');
      const x = s * W * 0.5,
        wx = s * 0.24,
        ww = 0.3;
      b.box(x, 0.01, 0, W - 0.01, 1.18, 0.045);
      b.box(x, 1.74, 0, W - 0.01, 0.34, 0.045);
      const a = s * 0.005,
        d = wx - (s * ww) / 2,
        e = wx + (s * ww) / 2,
        f = s * (W - 0.005);
      b.box((a + d) / 2, 1.19, 0, Math.abs(d - a), 0.55, 0.045);
      b.box((e + f) / 2, 1.19, 0, Math.abs(f - e), 0.55, 0.045);
      b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.22, env: 2, side: THREE.DoubleSide, key: 'wireglass' }), '#b4c8be');
      b.pic(wx, 1.465, 0, ww, 0.55);
      b.use(T.blk(), '#3a403c');
      for (let i = 1; i < 8; i++) b.box(wx - ww / 2 + (i * ww) / 8, 1.19, 0, 0.0022, 0.55, 0.002);
      for (let i = 1; i < 14; i++) b.box(wx, 1.19 + (i * 0.55) / 14, 0, ww, 0.0022, 0.002);
      b.use(T.chr(), '#c9b27a');
      b.box(s * 0.1, 0.9, 0.03, 0.07, 0.3, 0.008);
      b.bar(s * 0.1, 0.95, 0.06, s * 0.1, 1.15, 0.06, 0.012, 6);
    }
    c.art.hang(b, 'd-gym', 0, 2.215, 0.03, 0.62);
  });
  /* a mop across the handles means the floor is wet */
  T.at(b, W0 + 0.06, 1.05, -1.6, PI / 2, () => {
    b.use(T.wd(), '#c8a878');
    b.bar(-0.62, 0.02, 0.02, 0.62, -0.02, 0.02, 0.013, 6);
  });
}
export { bench };
