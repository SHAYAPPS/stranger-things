// Tuesday morning. Everybody who owns a flashlight is here, and nobody has touched the donuts.
import * as THREE from 'three';
import type { World } from '../../core/world';
import type { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { parkedCar } from '../../kit/cars';
import { matt, shiny } from '../oldtown/common';
import { damp, lerp, PI, rng, TAU, V } from '../../core/util';
import { shoreZ } from './ground';
import { flat, pic, uv } from './art';
import { part } from './edge';
const steel = () => mat('metal', { rough: 0.32, env: 1.3, key: 'urn' });
/** where the volunteers stand: a dozen places along the edge, from west to east, each looking at the water */
export const POSTS: [number, number][] = [
  [-35, -1.9],
  [-31.5, -1.8],
  [-28, -1.9],
  [-24.6, -1.8],
  [-20.6, -1.7],
  [-17, -1.8],
  [6.2, -2.3],
  [9.6, -2.1],
  [13.6, -2],
  [17.4, -1.9],
  [21.6, -1.9],
  [26, -1.8],
];
export function search(w: World) {
  const b = w.b,
    h = w.phys.height,
    r = rng(14);
  /* the table */
  const tx = -10.6,
    tz = -13.6,
    ty = h(tx, tz) + 0.05,
    yaw = 0.16;
  b.push().t(tx, ty, tz).ry(yaw);
  b.use(mat('wood', { rough: 0.6 }), '#c9b48e');
  b.box(0, 0.71, 0, 1.9, 0.035, 0.76, { r: 0.01 });
  b.use(mat('metal', { rough: 0.6 }), '#4a5052');
  for (const s of [1, -1]) {
    for (const q of [1, -1]) b.bar(s * 0.78, 0, q * 0.31, s * 0.7, 0.71, q * 0.28, 0.014, 6);
    b.bar(s * 0.76, 0.2, -0.3, s * 0.76, 0.2, 0.3, 0.01, 5);
  }
  b.solid(0, 0, 0, 1.9, 0.75, 0.8);
  const y = 0.745;
  // the urn: forty cups, and it is the second one
  b.use(steel(), '#d8dcdc');
  b.lathe(
    -0.62,
    y,
    -0.08,
    [
      [0.001, 0],
      [0.13, 0],
      [0.135, 0.03],
      [0.128, 0.05],
      [0.132, 0.4],
      [0.14, 0.42],
      [0.12, 0.46],
      [0.03, 0.49],
      [0.001, 0.49],
    ],
    22,
  );
  b.use(matt(), '#1c1a18');
  b.sphere(-0.62, y + 0.51, -0.08, 0.022, 0.018, 0.022, 10, 6);
  b.bar(-0.62, y + 0.1, 0.05, -0.62, y + 0.1, 0.11, 0.013, 7);
  b.bar(-0.62, y + 0.1, 0.1, -0.62, y + 0.065, 0.105, 0.012, 7);
  for (const s of [1, -1])
    b.tube(
      [
        [-0.62 + s * 0.13, y + 0.34, -0.08],
        [-0.62 + s * 0.185, y + 0.33, -0.08],
        [-0.62 + s * 0.185, y + 0.27, -0.08],
        [-0.62 + s * 0.13, y + 0.26, -0.08],
      ],
      0.009,
      6,
    );
  // cups, in a tower and singly
  b.use(matt(), '#efe9dc');
  for (let i = 0; i < 9; i++)
    b.lathe(
      -0.36,
      y + i * 0.017,
      -0.2,
      [
        [0.026, 0],
        [0.036, 0.085],
        [0.033, 0.085],
        [0.024, 0.006],
      ],
      12,
    );
  for (const [x, z, k] of [
    [-0.42, 0.18, 1],
    [-0.27, 0.06, 1],
    [0.8, 0.2, 0],
  ] as const) {
    b.use(matt(), '#efe9dc');
    b.lathe(
      x,
      y,
      z,
      [
        [0.001, 0],
        [0.026, 0],
        [0.036, 0.085],
        [0.033, 0.085],
        [0.03, 0.06 * k + 0.004],
        [0.001, 0.06 * k + 0.004],
      ],
      12,
    );
    if (k) {
      b.use(shiny(), '#2a1810');
      b.cyl(x, y + 0.058, z, 0.031, 0.031, 0.004, 12);
    }
  }
  // donuts, half price, and still all there
  b.use(matt(), '#f0d8d0');
  b.box(0.12, y, -0.1, 0.44, 0.012, 0.24);
  for (const [bx, bz, bw, bd] of [
    [0.12, -0.215, 0.44, 0.01],
    [0.12, 0.015, 0.44, 0.01],
    [-0.095, -0.1, 0.01, 0.24],
    [0.335, -0.1, 0.01, 0.24],
  ])
    b.box(bx, y, bz, bw, 0.055, bd);
  b.push()
    .t(0.12, y + 0.055, -0.22)
    .rx(-1.15 + PI / 2 - 0.55);
  pic(b, 'donut', 0, 0.12, 0.008, 0.44, 0.22);
  b.use(matt(), '#e0c0b8');
  b.box(0, 0, 0, 0.44, 0.24, 0.006);
  b.pop();
  for (let i = 0; i < 8; i++) {
    const dx = -0.035 + (i % 4) * 0.104,
      dz = -0.155 + Math.floor(i / 4) * 0.108;
    b.use(matt(), ['#a8743c', '#6a3a20', '#d8a8b0', '#b8844a'][(i * 3) % 4]);
    b.tube(
      Array.from({ length: 11 }, (_, k) => [dx + 0.028 * Math.cos((k / 10) * TAU), y + 0.032, dz + 0.028 * Math.sin((k / 10) * TAU)]),
      0.018,
      7,
    );
  }
  // the clipboard
  b.use(mat('wood'), '#8a6a48');
  b.box(0.62, y, 0.05, 0.26, 0.008, 0.36);
  flat(b, 'sheet', 0.62, y + 0.011, 0.07, 0.24, 0.3);
  b.use(steel(), '#c8ccca');
  b.box(0.62, y + 0.008, -0.11, 0.1, 0.016, 0.035);
  b.use(shiny(), '#2a3f8a');
  b.bar(0.68, y + 0.018, 0.02, 0.73, y + 0.018, 0.16, 0.0045, 6);
  // two thermoses, and one lantern that has been on all night
  for (const [x, z, c] of [
    [-0.12, 0.24, '#7a2f28'],
    [-0.02, 0.27, '#3a5a48'],
  ] as const) {
    b.use(shiny(), c);
    b.cyl(x, y, z, 0.045, 0.045, 0.23, 14);
    b.use(steel(), '#d0d4d4');
    b.cyl(x, y + 0.23, z, 0.042, 0.036, 0.07, 14);
  }
  b.pop();
  w.obj.coffee = V(tx - 0.62 * Math.cos(yaw), ty + 1.0, tz + 0.62 * Math.sin(yaw) + 0.1);
  w.obj.sheetP = V(tx + 0.62 * Math.cos(yaw), ty + 0.85, tz - 0.62 * Math.sin(yaw) + 0.1);
  steam(w, tx - 0.62 * Math.cos(yaw), ty + y + 0.52, tz + 0.62 * Math.sin(yaw) - 0.08);
  // blankets on a chair, flashlights in a crate
  b.push()
    .t(tx + 1.7, h(tx + 1.7, tz + 0.1) + 0.05, tz + 0.1)
    .ry(-0.5);
  b.use(mat('metal', { rough: 0.6 }), '#5a6062');
  for (const s of [1, -1]) {
    b.bar(s * 0.2, 0, 0.2, s * 0.2, 0.44, -0.16, 0.011, 6);
    b.bar(s * 0.2, 0, -0.22, s * 0.2, 0.86, -0.2, 0.011, 6);
  }
  for (let i = 0; i < 4; i++) {
    b.use(mat('fabric'), ['#6a7a6a', '#8a4a3a', '#c8b890', '#4a5a72'][i]);
    b.box(0.01 * i, 0.44 + i * 0.075, 0, 0.46 - i * 0.01, 0.072, 0.4, { r: 0.03 });
  }
  b.pop();
  b.push()
    .t(tx - 1.55, h(tx - 1.55, tz + 0.3) + 0.05, tz + 0.3)
    .ry(0.4);
  b.use(mat('plank'), '#a08a68');
  b.box(0, 0, 0, 0.62, 0.02, 0.42);
  for (const s of [1, -1]) {
    b.box(0, 0, s * 0.2, 0.62, 0.26, 0.018);
    b.box(s * 0.3, 0, 0, 0.018, 0.26, 0.42);
  }
  for (let i = 0; i < 9; i++) {
    b.use(shiny(), r.pick(['#c23a28', '#2a2a2a', '#c8a030', '#3a5a72']));
    const x = -0.24 + (i % 5) * 0.12,
      z = i < 5 ? 0.08 : -0.08;
    b.bar(x, 0.04, z, x + 0.02 * r.s(), 0.3, z + 0.04 * r.s(), 0.017, 8);
    b.bar(x, 0.28, z, x + 0.005, 0.33, z, 0.027, 9);
  }
  b.pop();
  /* cars: in the lot, and all the way up the hill, two wheels in the grass */
  const car = (k: any, c: string, x: number, z: number, a: number) =>
    parkedCar(b, k, c, x, h(x, z) + (Math.abs(z + 15.5) < 5.5 && x < -3 ? 0.05 : 0.02), z, a);
  const hz = -18.9,
    hx = -9.6;
  car('wagon', '#7a4a34', hx, hz, 0.2);
  car('pickup', '#4a6a5a', -17.4, -18.7, 0.12);
  car('van', '#d8d4c4', -19.4, -4.4, 1.9);
  car('sedan', '#8a7a5a', 5.15, -51.5, 0.03);
  car('hatch', '#a8402f', 5.2, -57.4, -0.04);
  car('sedan', '#4a5a78', -5.2, -50.4, 0.02);
  car('wagon', '#8a8a80', -5.15, -56.6, 0.05);
  car('pickup', '#b8a46a', -5.25, -63, -0.03);
  /* the map on the hood, with a stone on each corner */
  const my = h(hx, hz) + 1.035,
    a = 0.2,
    fx = hx + Math.sin(a) * 1.62,
    fz = hz + Math.cos(a) * 1.62;
  const g = part(w, fx, my, fz, (q) => {
    q.ry(a + PI).rx(-0.06);
    const u = uv('map');
    q.use(mat(null, { map: null as any, rough: 0.9, key: 'mapback' }), '#d8d0b4');
    flat(q, 'map', 0, 0.004, 0, 1.0, 0.75);
    void u;
    q.use(mat('stone'), '#a8a498');
    for (const s of [1, -1]) for (const c of [1, -1]) q.sphere(s * 0.45, 0.022, c * 0.33, 0.045, 0.028, 0.036, 8, 6);
    q.use(matt(), '#c23a28');
    q.box(0.62, 0, 0.1, 0.12, 0.05, 0.09, { r: 0.01 });
    pic(q, 'hood', 0.62, 0.025, 0.146, 0.1, 0.045);
  });
  const e = V();
  w.obj.map = {
    /** the middle of the map */
    p: V(fx, my + 0.05, fz),
    group: g,
    /** a point of the map in the world: u from left to right, v from the bottom up, 0 to 1 */
    at(u: number, v: number) {
      e.set((u - 0.5) * 1.0, 0.012, (0.5 - v) * 0.75)
        .applyAxisAngle(V(1, 0, 0), -0.06)
        .applyAxisAngle(V(0, 1, 0), a + PI);
      return V(fx + e.x, my + e.y, fz + e.z);
    },
    /** put a pin in it */
    pin(u: number, v: number, col = '#c23a28') {
      const p = this.at(u, v);
      return part(w, p.x, p.y, p.z, (q) => {
        q.use(steel(), '#c8ccca');
        q.bar(0, 0, 0, 0.004, 0.034, 0.003, 0.0014, 4);
        q.use(shiny(), col);
        q.sphere(0.005, 0.04, 0.004, 0.011, 0.011, 0.011, 10, 8);
      });
    },
  };
  w.mark('hood', fx + Math.sin(a) * 1.15, fz + Math.cos(a) * 1.15, a + PI);
  for (const [i, s] of [
    [1, -1],
    [2, 1],
  ] as const)
    w.mark('hood' + i, fx + s * 1.25 * Math.cos(a), fz - s * 1.25 * Math.sin(a), a - (s * PI) / 2);
  /* the divers' things, on a tarp beside the dock */
  const cx = -17.4,
    cz = -1.2,
    n = 7;
  b.use(mat('fabric', { side: THREE.DoubleSide, key: 'tarp' }), '#3f6a8a');
  b.surf(
    n,
    n,
    (u, v) => {
      const x = cx + (u - 0.5) * 2.9 + 0.12 * Math.sin(v * 7),
        z = cz + (v - 0.5) * 2.2 + 0.1 * Math.sin(u * 6);
      return [x, h(x, z) + 0.035 + 0.03 * Math.abs(Math.sin(u * 9 + v * 5)), z];
    },
    { flip: true },
  );
  const on = (x: number, z: number) => h(cx + x, cz + z) + 0.055;
  const tank = (x: number, z: number, yaw: number, c: string) => {
    b.push()
      .t(cx + x, on(x, z) + 0.095, cz + z)
      .ry(yaw)
      .rx(PI / 2);
    b.use(shiny(), c);
    b.lathe(
      0,
      -0.34,
      0,
      [
        [0.001, 0],
        [0.08, 0],
        [0.092, 0.03],
        [0.092, 0.55],
        [0.07, 0.62],
        [0.03, 0.65],
        [0.001, 0.65],
      ],
      16,
    );
    b.use(steel(), '#c8ccca');
    b.cyl(0, 0.31, 0, 0.022, 0.022, 0.07, 10);
    b.box(0, 0.35, 0, 0.09, 0.03, 0.035);
    b.pop();
  };
  tank(-0.9, 0.2, 0.3, '#d8b030');
  tank(-0.62, 0.24, 0.36, '#d8b030');
  tank(-0.3, 0.1, 0.2, '#8a9294');
  const fin = (x: number, z: number, yaw: number) => {
    b.push()
      .t(cx + x, on(x, z) + 0.01, cz + z)
      .ry(yaw);
    b.use(matt(), '#1f2326');
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.12, 0, 0)
        .ry(s * 0.12);
      b.quad([-0.05, 0.03, 0.12], [0.05, 0.03, 0.12], [0.1, 0.012, -0.34], [-0.1, 0.012, -0.34]);
      b.box(0, 0, 0.17, 0.1, 0.07, 0.2, { r: 0.03 });
      b.pop();
    }
    b.pop();
  };
  fin(0.35, -0.3, 0.4);
  fin(0.95, -0.12, -0.2);
  // a rope with a rag every ten feet
  b.use(matt(), '#d8c8a0');
  const P: number[][] = [];
  for (let i = 0; i <= 90; i++) {
    const q = i / 90,
      A = q * TAU * 6,
      R = 0.24 + 0.03 * Math.sin(i * 1.7);
    P.push([cx + 0.75 + Math.cos(A) * R, on(0.75, 0.6) + 0.02 + 0.016 * Math.floor(q * 6), cz + 0.62 + Math.sin(A) * R]);
  }
  b.tube(P, 0.011, 5);
  b.use(matt(), '#c23a28');
  for (let i = 0; i < 5; i++) {
    const A = i * 1.31;
    b.box(cx + 0.75 + Math.cos(A) * 0.25, on(0.75, 0.6) + 0.07, cz + 0.62 + Math.sin(A) * 0.25, 0.05, 0.03, 0.03);
  }
  // two masks, the slate, a big lamp
  for (const [x, z] of [
    [0.1, 0.62],
    [-0.18, 0.7],
  ] as const) {
    b.push()
      .t(cx + x, on(x, z) + 0.04, cz + z)
      .rx(-0.7);
    b.use(matt(), '#1f2326');
    b.box(0, -0.04, 0, 0.17, 0.09, 0.05, { r: 0.02 });
    b.use(shiny(), '#8ab0b8');
    b.box(0, -0.028, 0.026, 0.14, 0.065, 0.006);
    b.pop();
  }
  b.push()
    .t(cx - 0.02, on(-0.02, -0.72), cz - 0.72)
    .ry(PI + 0.2)
    .rx(-0.62);
  b.use(matt(), '#1a1e1c');
  b.box(0, 0, -0.012, 0.36, 0.25, 0.012);
  pic(b, 'slate', 0, 0.125, 0.004, 0.34, 0.23);
  b.pop();
  w.obj.slate = V(cx - 0.02, on(0, -0.72) + 0.2, cz - 0.72);
  /* a stake with an orange rag at each man's place */
  POSTS.forEach(([x, dz], i) => {
    const z = shoreZ(x) + dz,
      sx = x + 0.55,
      gy = h(sx, z);
    b.use(mat('wood'), '#c8b48c');
    b.box(sx, gy - 0.2, z, 0.035, 1.05, 0.035);
    b.use(mat('fabric', { side: THREE.DoubleSide, wind: 1, key: 'rag' }), '#e0661f');
    b.quad([sx, gy + 0.6, z + 0.02], [sx + 0.2, gy + 0.55, z + 0.05], [sx + 0.22, gy + 0.78, z + 0.05], [sx, gy + 0.82, z + 0.02]);
    w.mark('vol' + (i + 1), x, z, 0.18 * Math.sin(i * 2.1));
  });
  w.obj.posts = POSTS.map((_, i) => 'vol' + (i + 1));
  // where people stand with a cup in both hands
  w.mark('coffee', tx - 0.35, tz + 1.15, PI);
  [
    [-1.9, 1.5, 2.2],
    [-0.6, 2.1, 2.9],
    [0.9, 1.9, -2.7],
    [2.1, 1.2, -2.1],
    [2.9, -0.4, -1.5],
    [-2.9, 0.2, 1.6],
  ].forEach(([x, z, q], i) => w.mark('stand' + (i + 1), tx + x, tz + z, q));
  w.mark('divers', cx + 2.0, cz - 1.5, -2.2);
  // where the line of them starts, by the stones on the other side of the road
  w.mark('volunteers', 3.1, -3.2, 0.2);
  /* a float with a flag where they went down. Now and then it says that they are still breathing */
  const f = part(w, -9.8, 0, 13.4, (q) => {
    q.use(shiny(), '#d8602a');
    q.sphere(0, 0.02, 0, 0.2, 0.13, 0.2, 16, 10);
    q.use(mat('wood'), '#d8d0b8');
    q.bar(0, 0.1, 0, 0, 0.98, 0, 0.012, 6);
    pic(q, 'dive', 0.17, 0.82, 0.004, 0.32, 0.24);
    q.push().ry(PI);
    pic(q, 'dive', -0.17, 0.82, 0.004, 0.32, 0.24);
    q.pop();
  });
  w.obj.float = f;
  let next = 2,
    left = 0;
  w.ups.push((dt, t) => {
    f.position.y = 0.03 * Math.sin(t * 1.3);
    f.rotation.set(0.06 * Math.sin(t * 1.1), 0.3 * Math.sin(t * 0.4), 0.07 * Math.sin(t * 0.9 + 1));
    if ((next -= dt) < 0) {
      if (left <= 0) left = 5;
      left--;
      next = left ? 0.35 + 0.3 * Math.abs(Math.sin(t * 9)) : 5.5;
      w.obj.ripple?.(-9.2 + 0.5 * Math.sin(t * 3), 14.6 + 0.5 * Math.cos(t * 5), 0.55);
    }
  });
  void damp;
  void lerp;
}
/** a thread of steam */
function steam(w: World, x: number, y: number, z: number) {
  const N = 26,
    g = new THREE.BufferGeometry(),
    p = new Float32Array(N * 2 * 3),
    c = new Float32Array(N * 2 * 4),
    I: number[] = [];
  for (let i = 0; i < N - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.BufferAttribute(c, 4));
  g.setIndex(I);
  const m = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }),
  );
  m.frustumCulled = false;
  w.scene.add(m);
  w.ups.push((_, t) => {
    for (let i = 0; i < N; i++) {
      const k = i / (N - 1),
        o = 0.05 * k * Math.sin(t * 1.4 - k * 5) + 0.11 * k * k * Math.sin(t * 0.63 - k * 2.4) + 0.16 * k * k,
        q = 0.05 * k * Math.cos(t * 1.1 - k * 4),
        wd = 0.012 + 0.075 * k;
      for (const s of [0, 1]) {
        const j = i * 2 + s;
        p[j * 3] = x + o + (s ? wd : -wd);
        p[j * 3 + 1] = y + k * 0.95;
        p[j * 3 + 2] = z + q;
        c[j * 4] = c[j * 4 + 1] = c[j * 4 + 2] = 0.8;
        c[j * 4 + 3] = 0.24 * Math.sin(Math.min(1, k * 4) * (PI / 2)) * (1 - k) * (0.7 + 0.3 * Math.sin(t * 2 - k * 7));
      }
    }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  });
}
export type { Builder };
