// What stands and lies on the bare ring: posts nobody has seen for thirty years, a gate, stumps, the reeds where the edge used to be,
// and Captain Lund, who has moved his dock seven times since August.
import * as THREE from 'three';
import type { World } from '../../core/world';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { board } from '../../kit/signs';
import * as X from '../../kit/ext';
import { matt, shiny } from '../oldtown/common';
import { E } from '../../core/engine';
import { clamp, damp, fbm, lerp, PI, rng, smooth, TAU, V } from '../../core/util';
import type { ShoreV } from './index';
import { lined, roadY } from './ground';
import { flat, onRoad, pic, sign } from './art';
const old = () => lined('wood', { rough: 0.95, bump: 1.2 });
/** something that moves: built around its own zero, standing at x, y, z */
export const part = (w: World, x: number, y: number, z: number, f: (b: Builder) => void) => {
  const g = new THREE.Group(),
    b = new Builder();
  f(b);
  b.build(g);
  g.traverse((o: any) => o.isMesh && ((o.castShadow = o.receiveShadow = true), (o.matrixAutoUpdate = true)));
  g.position.set(x, y, z);
  w.scene.add(g);
  return g;
};
/** a cedar post, thin where the waves have been at it */
const post = (b: Builder, x: number, y: number, z: number, h: number, r: () => number, lean = 0.09, k = 1) => {
  b.push()
    .t(x, y - 0.5, z)
    .ry(r() * TAU)
    .rx((r() - 0.5) * 2 * lean)
    .rz((r() - 0.5) * 2 * lean);
  b.use(old(), ['#a89c86', '#968a76', '#b4aa96'][Math.floor(r() * 3)]);
  const H = h + 0.5,
    wa = 0.5 + h * (0.35 + 0.2 * r());
  b.lathe(
    0,
    0,
    0,
    [
      [0.001, 0],
      [0.085 * k, 0],
      [0.08 * k, wa * 0.7],
      [(0.05 + 0.014 * r()) * k, wa],
      [0.075 * k, wa + 0.22],
      [0.08 * k, H - 0.04],
      [0.05 * k, H + 0.015 * r()],
      [0.001, H + 0.03],
    ],
    9,
  );
  b.pop();
};
/** the fence along the old road, and the gate in it. It goes into the lake and does not come out */
export function fence(w: World, v: ShoreV) {
  const fog = v === 'fog',
    b = w.b,
    r = rng(51),
    h = w.phys.height,
    right = fog ? [-1.2, 1, 3.1, 5.3, 12.6, 14.8] : [-1.2, 1, 3.1, 5.3, 7.5, 9.7, 11.9, 14.1],
    left = fog ? [] : [5.4, 7.6, 9.9, 12.2, 14.3],
    tops: [number, number, number][] = [];
  for (const z of right) {
    const x = 6.9 + 0.12 * Math.sin(z * 1.7),
      g = h(x, z),
      H = z === 3.1 || z === 5.3 ? 1.62 : 1.46 - 0.05 * Math.abs(Math.sin(z * 3));
    post(b, x, g, z, H, r, z === 3.1 || z === 5.3 ? 0.02 : 0.1, z === 3.1 || z === 5.3 ? 1.5 : 1);
    tops.push([x, g + H, z]);
    w.phys.cyl(x, z, 0.1, g - 1, g + H, { nocam: true });
  }
  for (const z of left) post(b, -6.6 + 0.16 * Math.sin(z * 2.3), h(-6.6, z), z, 1.42 - 0.1 * r(), r, 0.14);
  // one wire is still there, and what the lake hung on it
  const span = (a: number[], c: number[], k: number, sag: number) => {
    b.use(mat('metal', { rough: 0.8 }), '#5a3a28');
    const at = (t: number) => [lerp(a[0], c[0], t) - 0.09, lerp(a[1], c[1], t) - k - sag * 4 * t * (1 - t), lerp(a[2], c[2], t)];
    b.tube(
      Array.from({ length: 9 }, (_, i) => at(i / 8)),
      0.006,
      4,
    );
    b.use(mat(null, { rough: 1, side: THREE.DoubleSide, key: 'lakeweed' }), '#6e6a48');
    for (let i = 0; i < 5; i++) {
      const t = 0.12 + 0.76 * r(),
        p = at(t),
        L = 0.12 + 0.3 * r(),
        d = 0.05 + 0.05 * r();
      b.quad([p[0], p[1] - L, p[2] - d * 0.4], [p[0] + 0.02, p[1] - L * 0.9, p[2] + d * 0.6], [p[0], p[1], p[2] + d], [p[0], p[1], p[2] - d]);
    }
  };
  span(tops[0], tops[1], 0.16, 0.1);
  span(tops[1], tops[2], 0.16, 0.16);
  if (!fog) {
    span(tops[3], tops[4], 0.12, 0.2);
    span(tops[5], tops[6], 0.14, 0.12);
  }
  // the gate: five bars and a brace, on two hinges that have no business still working
  const hy = h(6.9, 3.1),
    g = part(w, 6.86, hy + 0.2, 3.24, (q) => {
      q.use(old(), '#b0a48e');
      for (let i = 0; i < 5; i++) q.box(0, 0.02 + i * 0.235, 0.96, 0.035, 0.1, 1.86);
      for (const z of [0.06, 1.86]) q.box(0.03, -0.04, z, 0.045, 1.2, 0.09);
      q.bar(0.045, 0.06, 0.1, 0.045, 1.0, 1.8, 0.03, 5);
      q.use(mat('metal', { rough: 0.75 }), '#4a3226');
      for (const y of [0.18, 0.86]) {
        q.box(0.05, y, 0.16, 0.03, 0.05, 0.42);
        q.cyl(0.0, y - 0.03, -0.03, 0.022, 0.022, 0.12, 8);
      }
      q.box(0.055, 0.6, 1.8, 0.03, 0.04, 0.2);
    });
  let to = -0.62,
    was = -0.62,
    k = 1;
  g.rotation.y = to;
  w.obj.gate = {
    p: V(6.3, hy + 1.1, 4.1),
    /** true while it stands open */
    get open() {
      return to < -0.2;
    },
    /** open it, or shut it the way people do who were brought up properly */
    set(open: boolean) {
      was = g.rotation.y;
      to = open ? -1.25 : 0;
      k = 0;
    },
  };
  const col = w.phys.box(6.86, 4.2, 0.12, 2, hy - 0.3, hy + 1.35, 0, { nocam: true });
  (col as any).off = true;
  w.ups.push((dt, t) => {
    if (k < 1) {
      k = Math.min(1, k + dt / 1.7);
      g.rotation.y = lerp(was, to, smooth(0, 1, k)) + (k > 0.8 && to === 0 ? 0.03 * Math.sin((k - 0.8) * 60) * (1 - k) * 5 : 0);
      (col as any).off = to < -0.2 || k < 1;
    } else if (to < -0.2) g.rotation.y = to + 0.018 * Math.sin(t * 0.7) * (0.4 + w.env.wind!);
  });
}
/** the ring itself: stumps from when they cleared the valley, wood that came down with the ice */
export function wrack(w: World) {
  const b = w.b,
    h = w.phys.height,
    r = rng(77);
  const stump = (x: number, z: number, s: number) => {
    const y = h(x, z),
      n = 6 + Math.floor(r() * 3),
      a0 = r() * TAU,
      up = 0.16 + 0.2 * r();
    b.push().t(x, y, z);
    b.use(old(), ['#a49a88', '#b8ae9c', '#8e8474'][Math.floor(r() * 3)]);
    // the water has taken the ground from under it
    b.lathe(
      0,
      up * s,
      0,
      [
        [0.001, 0.02],
        [0.2 * s, 0],
        [0.27 * s, 0.1 * s],
        [0.225 * s, 0.24 * s],
        [0.21 * s, 0.5 * s],
        [0.19 * s, 0.53 * s],
        [0.001, 0.525 * s],
      ],
      11,
    );
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * TAU + r.s() * 0.3,
        L = (0.62 + 0.75 * r()) * s,
        P: number[][] = [];
      for (let k = 0; k <= 5; k++) {
        const t = k / 5,
          d = 0.14 * s + L * t,
          px = Math.sin(a + 0.35 * t * Math.sin(i * 3)) * d,
          pz = Math.cos(a + 0.35 * t * Math.sin(i * 3)) * d,
          gy = h(x + px, z + pz) - y;
        P.push([px, lerp(up * s + 0.12 * s, gy - 0.05, Math.pow(t, 1.4)) + 0.13 * s * Math.sin(t * PI), pz]);
      }
      b.tube(P, (t) => lerp(0.075, 0.014, t) * s, 6);
    }
    b.pop();
    w.phys.cyl(x, z, 0.24 * s, y - 0.2, y + (up + 0.5) * s, { nocam: true });
  };
  for (const [x, z, s] of [
    [12.6, -6.4, 1],
    [15.8, -4.4, 0.8],
    [22.4, -3.4, 1.15],
    [25.6, 0.2, 0.9],
    [18.4, 5.0, 1.05],
    [11.2, 7.4, 0.9],
    [29.5, -6.2, 1],
    [-17.6, 3.3, 0.85],
    [-21.6, 1.4, 1.1],
    [-27.2, -3.6, 1],
    [-30.4, 1.0, 0.8],
    [-25.4, 5.4, 0.9],
    [34, -2.6, 1.2],
  ])
    stump(x, z, s);
  const log = (x: number, z: number, yaw: number, L: number, R: number) => {
    b.use(old(), r() < 0.5 ? '#c4bba8' : '#aea48f');
    const P: number[][] = [];
    for (let k = 0; k <= 7; k++) {
      const t = k / 7 - 0.5,
        px = x + Math.sin(yaw) * L * t + 0.12 * Math.sin(k * 1.9 + x),
        pz = z + Math.cos(yaw) * L * t;
      P.push([px, h(px, pz) + R * 0.72 + 0.04 * Math.sin(k * 2.3), pz]);
    }
    b.tube(P, (t) => R * lerp(1, 0.55, t), 8, true);
    for (let i = 0; i < 3; i++) {
      const q = P[2 + i * 2],
        a = r() * TAU;
      b.tube(
        [q, [q[0] + 0.16 * Math.cos(a), q[1] + 0.18, q[2] + 0.12 * Math.sin(a)], [q[0] + 0.3 * Math.cos(a), q[1] + 0.26, q[2] + 0.2 * Math.sin(a)]],
        (t) => R * 0.34 * (1 - 0.8 * t),
        5,
      );
    }
  };
  for (const [x, z, a, L, R] of [
    [13.4, -8.6, 1.35, 3.8, 0.15],
    [20.6, -7.4, 1.72, 2.6, 0.11],
    [27.0, -8.4, 1.4, 4.2, 0.17],
    [-29.4, -7.2, 1.6, 3.4, 0.14],
    [16.6, 2.6, 0.7, 2.4, 0.1],
    [-23.6, -0.6, 1.2, 2.2, 0.1],
    [9.2, -8.9, 1.9, 1.9, 0.08],
  ])
    log(x, z, a, L, R);
}
/** the reeds show where the lake is supposed to end: they stand up there on dry land, waiting */
export function reeds(w: World) {
  if (E.q.dens < 0.3) return;
  const b = new Builder(),
    r = rng(19);
  for (let i = 0; i < 8; i++) {
    const a = r() * TAU,
      d = 0.03 + 0.12 * r(),
      H = 1.05 + 0.55 * r(),
      bend = 0.12 + 0.34 * r(),
      wd = 0.011 + 0.006 * r(),
      x = Math.cos(a) * d,
      z = Math.sin(a) * d,
      sx = -Math.sin(a) * wd,
      sz = Math.cos(a) * wd;
    b.use(
      mat(null, { rough: 0.85, side: THREE.DoubleSide, wind: 1.5, trans: 0.5, key: 'reed' }),
      ['#c2a868', '#ab8f52', '#8f8a50', '#d0b67c'][i % 4],
    );
    let p: number[] | null = null;
    for (let k = 0; k <= 4; k++) {
      const t = k / 4,
        q = [x + Math.cos(a) * bend * t * t, H * t * (1 - 0.12 * t * bend), z + Math.sin(a) * bend * t * t],
        s = 1 - t * 0.92;
      if (p) {
        const s0 = 1 - ((k - 1) / 4) * 0.92;
        b.quad(
          [p[0] - sx * s0, p[1], p[2] - sz * s0],
          [p[0] + sx * s0, p[1], p[2] + sz * s0],
          [q[0] + sx * s, q[1], q[2] + sz * s],
          [q[0] - sx * s, q[1], q[2] - sz * s],
        );
      }
      p = q;
    }
    if (i < 2) {
      b.use(mat(null, { rough: 0.85, side: THREE.DoubleSide, wind: 1.5, trans: 0.5, key: 'reed' }), '#9a8450');
      b.bar(x * 0.4, 0, z * 0.4, x * 0.4 + 0.05 * (i - 0.5), H + 0.16, z * 0.4, 0.005, 4);
      b.use(mat(null, { rough: 0.85, side: THREE.DoubleSide, wind: 1.5, trans: 0.5, key: 'reed' }), '#4a2c18');
      b.bar(x * 0.4 + 0.032 * (i - 0.5), H - 0.22, z * 0.4, x * 0.4 + 0.042 * (i - 0.5), H, z * 0.4, 0.016, 6);
    }
  }
  const geo = b.merged(),
    spots: [number, number, number][] = [];
  const h = w.phys.height,
    q = rng(4);
  for (let i = 0; i < 1500 && spots.length < 300 * E.q.dens; i++) {
    const x = q() < 0.62 ? q.r(5.4, 40) : -q.r(26.5, 42),
      z = q.r(-17, -1),
      y = h(x, z),
      band = Math.abs(x) < 8 ? 1.05 : 1.72;
    if (Math.abs(y - band) > 0.24 || fbm(x * 0.16 + 3, z * 0.16, 2) < 0.46) continue;
    // the way the dog goes, the way to Toby, and the sign
    if (x > 4 && x < 12 && z > -9.4 && Math.abs(z - lerp(-11.2, -2.4, (x - 4.4) / 7)) < 1.5) continue;
    if (Math.hypot(x - 5, z + 5.4) < 1.6) continue;
    spots.push([x, y, z]);
  }
  const im = new THREE.InstancedMesh(geo, mat(null, { rough: 0.85, side: THREE.DoubleSide, wind: 1.5, trans: 0.5, key: 'reed' }), spots.length),
    o = new THREE.Object3D(),
    c = new THREE.Color();
  spots.forEach(([x, y, z], i) => {
    o.position.set(x, y - 0.03, z);
    o.rotation.set(q.s() * 0.12, q() * TAU, q.s() * 0.12);
    o.scale.setScalar(q.r(0.72, 1.18));
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
    im.setColorAt(i, c.setScalar(q.r(0.72, 1.12)));
  });
  im.castShadow = im.receiveShadow = true;
  w.scene.add(im);
}
/** the road, where it has been under water and is not now: mud, and a date for every time the lake let go of another piece of it */
export function road(w: World, v: ShoreV) {
  const fog = v === 'fog',
    b = w.b;
  if (!fog) {
    // seven dates, brushed on in white by the same hand
    const at = [-55, -45, -36.5, -28.5, -20, -12.2, 0.15];
    at.forEach((z, i) => {
      const x = i % 2 ? 1.5 : 1.62,
        y = roadY(z, false),
        s = Math.atan2(roadY(z + 0.4, false) - roadY(z - 0.4, false), 0.8);
      b.push()
        .t(x, y + 0.062, z)
        .rx(-s);
      flat(b, 'd_' + i, 0, 0, 0, 2.3, 0.56, PI, onRoad());
      b.pop();
    });
    w.obj.dates = V(1.55, roadY(0.15, false) + 0.6, 0.15);
  }
  // mud, thick at the water and thin further up
  const m = mat('silt', { decal: true, transparent: true, bump: 0.8, key: 'roadmud' }),
    nx = 14,
    z0 = fog ? -16 : -10,
    z1 = fog ? 64 : 11,
    nz = Math.round((z1 - z0) / (fog ? 0.8 : 0.42)),
    P: number[] = [],
    N: number[] = [],
    T: number[] = [],
    K: number[] = [],
    I: number[] = [];
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = lerp(-3.4, 3.4, i / nx),
        z = lerp(z0, z1, j / nz),
        a = Math.abs(x) / 3.4,
        far = fog ? smooth(-16, 26, z) * 0.62 : smooth(-10, 1.2, z) * 0.86,
        // the wheels and the feet of two weeks have worn it off the middle
        wear = 0.28 * Math.exp(-Math.pow((Math.abs(x) - 1.45) / 0.5, 2)),
        k = clamp(far * (0.55 + 0.7 * a * a) - wear + (fbm(x * 0.55 + 7, z * 0.4, 4) - 0.5) * 1.5 * (0.3 + far), 0, 0.93);
      P.push(x, w.phys.height(x, z) + 0.052 + 0.07 * (1 - a * a), z);
      N.push(0, 1, 0);
      T.push(x / 6, z / 6);
      const c = fog ? 0.82 : 1.25;
      K.push(c, c * 0.95, c * 0.86, k * smooth(0, 0.12, 1 - a + 0.05));
    }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(K, 4));
  g.setIndex(I);
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  w.scene.add(mesh);
}
/** a road sign that has been waiting under water for children to slow down */
export function slow(w: World) {
  const b = w.b,
    x = -4.75,
    z = 4.3,
    y = w.phys.height(x, z);
  b.push()
    .t(x, y, z)
    .ry(PI - 0.22)
    .rz(0.13)
    .rx(-0.05);
  b.use(old(), '#9c907c');
  b.box(0, -0.6, -0.07, 0.1, 2.55, 0.1);
  sign(b, 'slow', 0, 1.62, 0, 0.92, 0.7, '#6a5e4c');
  // mussels, along the bottom edge and up one side
  const r = rng(31);
  b.use(shiny(), '#3a3a34');
  for (let i = 0; i < 34; i++) {
    const s = 0.016 + 0.016 * r(),
      up = i % 3 === 0;
    b.sphere(up ? -0.47 + 0.03 * r() : -0.45 + 0.9 * r(), up ? 1.28 + 0.4 * r() * r() : 1.27 + 0.05 * r() * r(), 0.01, s, s * 1.5, s * 0.8, 6, 4);
  }
  b.pop();
  w.obj.slow = V(x + 0.3, y + 1.6, z - 0.2);
}
/** how far down it is. The red line is where the water belongs, and it is over your head */
export function gauge(w: World) {
  const b = w.b,
    x = -12.35,
    z = 3.6,
    y = -3 * 0.3048,
    H = 13.5 * 0.3048;
  b.push()
    .t(x, y, z)
    .ry(PI - 0.12);
  b.use(old(), '#8f8470');
  b.box(0, -0.6, -0.11, 0.16, H + 0.75, 0.16);
  sign(b, 'gauge', 0, H / 2, 0, 0.32, H, '#6a5e4c');
  b.pop();
  w.phys.cyl(x, z, 0.14, y - 1, y + H, { nocam: true });
  w.obj.gauge = V(x, 1.45, z);
}
/** the bait hut, on runners, because next month it will have to go up the hill again */
export function hut(w: World, v: ShoreV) {
  const b = w.b,
    x = -23,
    z = -13,
    yaw = 1.25,
    y = w.phys.height(x, z),
    W = 4.4,
    D = 3.2,
    H = 2.42,
    shut = v === 'night' || v === 'dawn',
    wall = '#7f9a92',
    bd = mat('board');
  b.push().t(x, y, z).ry(yaw);
  b.use(old(), '#7a6e5c');
  for (const s of [1, -1]) b.bar(-W / 2 - 0.55, 0.06, s * 1.1, W / 2 + 0.55, 0.06, s * 1.1, 0.13, 8);
  const y0 = 0.2,
    hx = 0.62,
    hw = 1.9,
    s0 = y0 + 0.95,
    s1 = y0 + 1.85;
  b.use(bd, wall);
  b.box(0, y0, -D / 2 + 0.05, W, H, 0.1);
  for (const s of [1, -1]) b.box(s * (W / 2 - 0.05), y0, 0, 0.1, H, D);
  // the front has a hatch to sell through and a door beside it
  b.box(-W / 2 + (W / 2 + hx - hw / 2) / 2, y0, D / 2 - 0.05, W / 2 + hx - hw / 2, H, 0.1);
  b.box(W / 2 - (W / 2 - hx - hw / 2) / 2, y0, D / 2 - 0.05, W / 2 - hx - hw / 2, H, 0.1);
  b.box(hx, y0, D / 2 - 0.05, hw, s0 - y0, 0.1);
  b.box(hx, s1, D / 2 - 0.05, hw, y0 + H - s1, 0.1);
  b.push().ry(PI / 2);
  for (const s of [1, -1])
    b.prism(
      [
        [-D / 2, y0 + H],
        [D / 2, y0 + H],
        [0, y0 + H + 0.72],
      ] as any,
      s * (W / 2 - 0.05) - 0.05,
      s * (W / 2 - 0.05) + 0.05,
    );
  b.pop();
  b.use(mat('shingle'), '#54504a');
  for (const s of [1, -1]) {
    b.push()
      .t(0, y0 + H + 0.4, s * D * 0.27)
      .rx(s * 0.424);
    b.box(0, -0.03, 0, W + 0.44, 0.07, D * 0.63);
    b.pop();
  }
  b.use(mat('plank'), '#6e5a44');
  b.box(0, y0 - 0.03, 0, W - 0.1, 0.05, D - 0.1);
  // inside, as far as anybody can see past him
  b.use(bd, '#5f6f68');
  b.box(0, y0 + 0.02, -D / 2 + 0.16, W - 0.3, H - 0.1, 0.02);
  b.use(mat('wood'), '#8a7458');
  b.box(hx, s0 - 0.02, D / 2 + 0.06, hw + 0.24, 0.045, 0.5);
  for (const k of [0, 1, 2]) b.box(0.4, s0 - 0.35 + k * 0.42, -D / 2 + 0.34, W - 1, 0.03, 0.3);
  const r = rng(6);
  for (let i = 0; i < 34; i++) {
    const k = i % 3,
      px = -W / 2 + 0.95 + Math.floor(i / 3) * 0.29;
    b.use(shiny(), r.pick(['#a83a2c', '#c8a45a', '#3a5a6a', '#d8d0bc', '#5a7048', '#e0b84a']));
    if (r() < 0.6) b.cyl(px, s0 - 0.32 + k * 0.42, -D / 2 + 0.34, 0.05, 0.05, 0.12 + 0.05 * r(), 10);
    else b.box(px, s0 - 0.32 + k * 0.42, -D / 2 + 0.34, 0.13, 0.09 + 0.1 * r(), 0.1);
  }
  // his chair, turned towards the lake
  b.use(mat('wood'), '#6a5442');
  b.box(-0.5, y0 + 0.42, 0.1, 0.42, 0.04, 0.42);
  b.box(-0.5, y0 + 0.46, -0.1, 0.42, 0.5, 0.035);
  for (const a of [-0.68, -0.32]) for (const c of [-0.08, 0.28]) b.box(a, y0, c, 0.035, 0.42, 0.035);
  // the hatch, held up by a stick, or let down for the night
  b.use(bd, '#6c857e');
  b.push().t(hx, s1, D / 2 + 0.03);
  if (shut) b.box(0, -(s1 - s0), 0.02, hw - 0.02, s1 - s0, 0.035);
  else {
    b.push().rx(1.34);
    b.box(0, 0, 0.02, hw, s1 - s0, 0.035);
    b.pop();
    b.use(mat('wood'), '#8a7458');
    b.bar(hw / 2 - 0.12, -(s1 - s0) + 0.02, 0.2, hw / 2 - 0.12, 0.17, 0.78, 0.014, 5);
  }
  b.pop();
  // door
  b.use(bd, '#5a726c');
  b.box(-1.35, y0, D / 2 + 0.01, 0.82, 1.92, 0.05);
  b.use(shiny(), '#c8a45a');
  b.sphere(-1.05, y0 + 0.95, D / 2 + 0.06, 0.03, 0.03, 0.03, 8, 6);
  // stove pipe, oars, vests
  b.use(mat('metal', { rough: 0.7 }), '#3a3a3a');
  b.cyl(1.5, y0 + H + 0.1, -0.9, 0.07, 0.07, 1.05, 10);
  b.cyl(1.5, y0 + H + 1.13, -0.9, 0.12, 0.04, 0.09, 10);
  b.use(mat('wood'), '#b8986a');
  for (const [k, a] of [
    [0, 0.1],
    [0.16, 0.14],
    [0.3, 0.07],
  ] as const) {
    b.push()
      .t(-W / 2 - 0.12 - k * 0.3, 0.02, 0.5 - k)
      .rz(-a * 0.7)
      .rx(-0.07);
    b.bar(0, 0, 0, 0, 1.75, 0, 0.02, 6);
    b.box(0, 1.7, 0, 0.022, 0.46, 0.13, { r: 0.01 });
    b.pop();
  }
  for (let i = 0; i < 4; i++) {
    b.use(mat('fabric'), i === 2 ? '#c8a030' : '#d0601f');
    b.box(-W / 2 - 0.1, y0 + 1.05, -0.35 - i * 0.3, 0.12, 0.52, 0.27, { r: 0.05 });
  }
  b.solid(0, 0, 0, W + 0.1, H + 1, D + 0.1);
  sign(b, 'hut', 0, y0 + H + 0.2, D / 2 + 0.3, 2.2, 0.55, '#8a7458');
  b.use(mat('wood'), '#6a5a46');
  for (const s of [1, -1]) b.bar(s * 0.8, y0 + H + 0.05, D / 2 - 0.02, s * 0.8, y0 + H + 0.2, D / 2 + 0.27, 0.018, 5);
  if (v === 'grey') sign(b, 'price', -1.35, y0 + 1.3, D / 2 + 0.06, 0.62, 0.31, '#8a7458');
  // the rules, beside the hatch
  sign(b, 'rules', W / 2 + 0.55, 1.35, D / 2 - 0.1, 0.78, 0.97, '#6a5a46');
  b.use(old(), '#8a7c66');
  for (const s of [1, -1]) b.box(W / 2 + 0.55 + s * 0.33, -0.3, D / 2 - 0.19, 0.07, 1.75, 0.07);
  w.obj.rules = b.world(W / 2 + 0.55, 1.35, D / 2 - 0.05);
  w.obj.hut = b.world(hx, s0 + 0.2, D / 2 + 0.2);
  w.obj.counter = b.world(hx + 0.45, s0 + 0.025, D / 2 + 0.17);
  // everything the lake gave back this summer, on a shelf, with a tag, in case somebody comes for it
  b.pop();
  found(w, x + Math.sin(yaw + PI / 2) * -4.0 + Math.sin(yaw) * 1.3, z + Math.cos(yaw + PI / 2) * -4.0 + Math.cos(yaw) * 1.3, yaw + 0.18);
}
/** the shelf of found things. One place on it is empty */
function found(w: World, x: number, z: number, yaw: number) {
  const b = w.b,
    y = w.phys.height(x, z),
    W = 1.9;
  b.push().t(x, y, z).ry(yaw);
  b.use(old(), '#a09480');
  for (const s of [1, -1]) {
    b.box(s * (W / 2 - 0.05), -0.2, -0.16, 0.07, 1.75, 0.07);
    b.box(s * (W / 2 - 0.05), -0.2, 0.16, 0.07, 1.2, 0.07);
  }
  for (const [k, d] of [
    [0.52, 0.42],
    [0.98, 0.42],
  ] as const)
    b.box(0, k, 0, W, 0.035, d);
  b.box(0, 1.42, -0.16, W, 0.16, 0.03);
  board(b, 0, 1.5, -0.14, 1.3, 0.13, 'Yours?', { bg: '#a09480', fg: '#a83a2c', frame: null as any });
  const T = (k: string, tx: number, ty: number, tz: number) => {
    b.push().t(tx, ty, tz).rx(-0.5);
    pic(b, 't_' + k, 0, 0, 0, 0.17, 0.09);
    b.pop();
  };
  const lo = 0.556,
    hi = 1.016;
  // teeth in a glass
  b.use(shiny(), '#b8c8c4');
  b.lathe(
    -0.72,
    hi,
    0,
    [
      [0.001, 0.004],
      [0.038, 0],
      [0.042, 0.1],
      [0.036, 0.1],
      [0.032, 0.012],
      [0.001, 0.012],
    ],
    12,
  );
  b.use(shiny(), '#e8dcc8');
  b.tube(
    [
      [-0.745, hi + 0.045, 0.01],
      [-0.735, hi + 0.045, -0.018],
      [-0.705, hi + 0.045, -0.018],
      [-0.695, hi + 0.045, 0.01],
    ],
    0.01,
    6,
  );
  T('teeth', -0.72, hi + 0.05, 0.14);
  // a clock that is right twice
  b.use(shiny(), '#c8a45a');
  b.push()
    .t(-0.3, hi + 0.11, 0)
    .rx(PI / 2);
  b.cyl(0, -0.04, 0, 0.1, 0.1, 0.08, 18);
  b.use(shiny(), '#efe8d4');
  b.cyl(0, 0.038, 0, 0.086, 0.086, 0.006, 18);
  b.use(matt(), '#231c14');
  b.pop();
  b.box(-0.3, hi + 0.108, 0.046, 0.006, 0.062, 0.003);
  b.push()
    .t(-0.3, hi + 0.11, 0.048)
    .rz(PI / 3.05);
  b.box(0, 0, 0, 0.008, 0.045, 0.003);
  b.pop();
  T('clock', -0.3, hi + 0.05, 0.15);
  // second prize
  b.use(shiny(), '#c8a45a');
  b.lathe(
    0.12,
    hi,
    0,
    [
      [0.001, 0],
      [0.05, 0],
      [0.05, 0.03],
      [0.012, 0.05],
      [0.012, 0.1],
      [0.045, 0.13],
      [0.052, 0.2],
      [0.044, 0.2],
      [0.001, 0.14],
    ],
    14,
  );
  T('trophy', 0.12, hi + 0.05, 0.14);
  // the empty place: a ring in the dust, and two tags
  b.use(matt(), '#6e6454');
  b.lathe(
    0.6,
    hi + 0.001,
    0,
    [
      [0.06, 0],
      [0.072, 0.0015],
      [0.072, 0],
    ].reverse(),
    20,
  );
  T('lamp', 0.5, hi + 0.05, 0.14);
  T('back', 0.71, hi + 0.05, 0.13);
  // below: golf balls in a minnow pail, one skate, a boot
  b.use(mat('metal', { rough: 0.5 }), '#9aa4a4');
  b.lathe(
    -0.62,
    lo,
    0,
    [
      [0.001, 0.004],
      [0.11, 0],
      [0.135, 0.2],
      [0.128, 0.2],
      [0.1, 0.06],
      [0.001, 0.06],
    ],
    16,
  );
  b.use(shiny(), '#efece0');
  const r = rng(12);
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      d = 0.03 * Math.sqrt(i);
    b.sphere(-0.62 + Math.cos(a) * d * 0.85, lo + 0.19 + 0.012 * r() - d * 0.12, Math.sin(a) * d * 0.85, 0.0215, 0.0215, 0.0215, 8, 6);
  }
  T('golf', -0.62, lo + 0.05, 0.17);
  b.use(matt(), '#e4e0d4');
  b.box(-0.05, lo + 0.05, -0.01, 0.09, 0.07, 0.25, { r: 0.03 });
  b.box(-0.05, lo + 0.1, -0.09, 0.085, 0.13, 0.09, { r: 0.03 });
  b.use(shiny(), '#a83a4a');
  for (const a of [-0.09, -0.01])
    for (const c of [-0.09, 0.09]) {
      b.push()
        .t(a, lo + 0.03, c)
        .rz(PI / 2);
      b.cyl(0, -0.012, 0, 0.03, 0.03, 0.024, 12);
      b.pop();
    }
  T('skate', -0.05, lo + 0.05, 0.17);
  b.use(matt(), '#4a4034');
  b.box(0.56, lo, 0.03, 0.1, 0.075, 0.27, { r: 0.03 });
  b.box(0.56, lo + 0.05, -0.06, 0.1, 0.26, 0.11, { r: 0.035 });
  T('boot', 0.56, lo + 0.05, 0.185);
  b.solid(0, 0, 0, W, 1.3, 0.45, { nocam: true });
  w.obj.found = b.world(0.5, hi + 0.15, 0.25);
  b.pop();
}
/** the pole in its tractor tire, and the rope that slaps against it when there is wind */
export function flag(w: World) {
  const b = w.b,
    x = -12,
    z = -9,
    y = w.phys.height(x, z);
  b.use(matt(), '#2a2826');
  b.lathe(
    x,
    y - 0.06,
    z,
    [
      [0.3, 0],
      [0.56, 0],
      [0.62, 0.1],
      [0.62, 0.24],
      [0.56, 0.34],
      [0.36, 0.34],
      [0.3, 0.3],
    ],
    22,
  );
  b.use(mat('concrete'), '#d8d4c8');
  b.cyl(x, y - 0.06, z, 0.34, 0.34, 0.33, 18);
  b.use(mat(null, { rough: 0.35, metal: 0.5 }), '#dedbd0');
  b.cyl(x, y, z, 0.055, 0.03, 7.4, 10, { solid: true, cap: false });
  b.sphere(x, y + 7.45, z, 0.08, 0.08, 0.08, 10, 8);
  b.use(mat(null, { rough: 0.3, metal: 0.8 }), '#b0aca0');
  b.box(x + 0.06, y + 1.1, z + 0.06, 0.02, 0.16, 0.03);
  w.phys.cyl(x, z, 0.6, y - 0.2, y + 0.3, { nocam: true });
  w.obj.flag = V(x, y + 1.2, z);
  const rope = part(w, x + 0.06, y + 7.3, z + 0.06, (q) => {
    q.use(matt(), '#cfc6ae');
    for (const s of [0, 1])
      q.tube(
        Array.from({ length: 13 }, (_, i) => [
          0.012 + s * 0.035 + 0.05 * Math.sin(i * 0.5 + s) * Math.sin((i / 12) * PI),
          -i * 0.515,
          0.02 * Math.cos(i * 1.1),
        ]),
        0.008,
        4,
      );
    q.use(mat(null, { rough: 0.3, metal: 0.8 }), '#b0aca0');
    q.sphere(0.04, -4.2, 0, 0.022, 0.045, 0.022, 8, 6);
  });
  w.obj.rope = rope;
  let slap = 0;
  /** make it slap now */
  w.obj.slap = () => (slap = 1);
  w.ups.push((dt, t) => {
    slap = damp(slap, 0, 1.6, dt);
    const k = (w.env.wind ?? 1) * 0.6 + slap * 1.6;
    rope.rotation.z = 0.007 * k * (Math.sin(t * 2.1) + 0.6 * Math.sin(t * 5.3)) + 0.004 * k;
    rope.rotation.x = 0.006 * k * Math.sin(t * 2.9 + 1);
  });
}
/** four rowboats: that makes him a captain */
export function boats(w: World, v: ShoreV) {
  const b = w.b,
    h = w.phys.height;
  X.boat(b, -19.5, h(-19.5, -7.2) - 0.02, -7.2, 0.5, '#2f6a68');
  X.boat(b, -21.6, h(-21.6, -6.6) - 0.02, -6.6, 0.72, '#c8642f');
  // one bottom up on two logs, waiting for paint
  const y = h(-25.6, -7.4);
  b.use(old(), '#8a7e6a');
  for (const s of [-0.9, 0.9]) b.bar(-26.4, y + 0.1, -7.4 + s, -24.8, y + 0.1, -7.4 + s * 0.96, 0.1, 7);
  b.push()
    .t(-25.6, y + 0.78, -7.4)
    .rz(PI);
  X.boat(b, 0, 0, 0, 0, '#d8d0ba');
  b.pop();
  // and one in the water, tied to the dock
  const g = part(w, -15.72, -0.13, 8.2, (q) => {
    X.boat(q, 0, 0, 0, 0.06, '#8c3a30');
    q.use(mat('wood'), '#b8986a');
    for (const s of [0.24, -0.2]) q.bar(s, 0.42, -1.2, s * 1.4, 0.46, 1.1, 0.018, 6);
    q.use(mat('metal', { rough: 0.4 }), '#a8b0b0');
    q.cyl(0.1, 0.1, -0.75, 0.09, 0.11, 0.2, 12);
  });
  w.obj.skiff = g;
  let rock = 0;
  w.obj.rock = () => (rock = 1);
  w.ups.push((dt, t) => {
    rock = damp(rock, 0, 0.7, dt);
    const c = v === 'grey' ? 1.3 : 0.8;
    g.position.y = -0.13 + 0.022 * c * Math.sin(t * 1.15);
    g.rotation.z = 0.03 * c * Math.sin(t * 0.93 + 1) + rock * 0.2 * Math.sin(t * 4.2);
    g.rotation.x = 0.016 * c * Math.sin(t * 1.4);
    g.position.x = -15.72 + 0.05 * Math.sin(t * 0.41);
  });
  b.use(matt(), '#cfc6ae');
  b.tube(
    [
      [-14.95, 0.62, 9.7],
      [-15.2, 0.4, 9.72],
      [-15.5, 0.42, 9.8],
      [-15.68, 0.5, 9.86],
    ],
    0.012,
    5,
  );
}
/** the end of the dock: a rod in a holder, a pail, a cushion. Its line goes down a long way */
export function rod(w: World) {
  const b = w.b,
    x = -13.42,
    z = 13.6,
    y = 0.5;
  b.use(mat('metal', { rough: 0.5 }), '#9aa4a4');
  b.cyl(x - 0.5, y, z - 0.35, 0.11, 0.135, 0.26, 14);
  b.use(mat('fabric'), '#8a3a34');
  b.box(x - 0.95, y, z - 0.15, 0.42, 0.07, 0.4, { r: 0.03 });
  b.use(mat('metal', { rough: 0.7 }), '#4a4a48');
  b.cyl(x + 0.2, y, z + 0.1, 0.028, 0.028, 0.34, 8);
  const N = 14,
    g = part(w, x + 0.2, y + 0.06, z + 0.1, (q) => {
      q.push().rx(0.62);
      q.use(mat('wood'), '#a87c4a');
      q.bar(0, 0, 0, 0, 0.34, 0, 0.016, 8);
      q.use(shiny(), '#2a2a2a');
      q.push()
        .t(0, 0.4, 0.05)
        .rz(PI / 2);
      q.cyl(0, -0.03, 0, 0.035, 0.035, 0.06, 12);
      q.pop();
      q.use(matt(), '#3a2a1a');
      q.tube(
        Array.from({ length: 8 }, (_, i) => [0, 0.34 + i * 0.2, 0.03 * i * i * 0.05]),
        (t) => lerp(0.008, 0.003, t),
        6,
      );
      q.pop();
    }),
    tip = V(x + 0.2, y + 0.06 + 1.74 * Math.cos(0.62) - 0.04, z + 0.1 + 1.74 * Math.sin(0.62) + 0.06),
    lp = new Float32Array(N * 3),
    lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: '#c8d0cc', transparent: true, opacity: 0.55 }));
  line.frustumCulled = false;
  w.scene.add(line);
  let tug = 0,
    up = 0,
    want = 0;
  const boat = part(w, tip.x, -2, tip.z + 0.5, (q) => {
    // a paper boat. There is a number on it
    q.use(mat(null, { rough: 0.9, side: THREE.DoubleSide, key: 'paperboat' }), '#efe8d6');
    const L = 0.11,
      B = 0.034,
      H = 0.05;
    for (const s of [1, -1]) {
      q.quad([0, 0, -L * 0.5], [0, 0, L * 0.5], [s * B, H, L * 0.72], [s * B, H, -L * 0.72]);
      q.tri(q.v(0, H * 0.4, L * 0.2, s, 0.3, 0, 0, 0), q.v(0, H * 0.4, -L * 0.2, s, 0.3, 0, 0, 0), q.v(0, H * 2.1, 0, s, 0.3, 0, 0, 0));
    }
    q.quad([-B, H, L * 0.72], [B, H, L * 0.72], [0, 0, L * 0.5], [0, 0, L * 0.5]);
    q.quad([B, H, -L * 0.72], [-B, H, -L * 0.72], [0, 0, -L * 0.5], [0, 0, -L * 0.5]);
  });
  boat.visible = false;
  w.obj.rod = {
    p: V(x + 0.1, y + 1.0, z - 0.1),
    /** something down there takes hold of it for a moment */
    tug: () => (tug = 1),
    /** wind the line in, or let it down again. What hangs on it is a paper boat */
    reel: (k: boolean) => (want = k ? 1 : 0),
    boat,
  };
  let next = 6;
  w.ups.push((dt, t) => {
    if ((next -= dt) < 0) {
      next = 9 + 14 * Math.abs(Math.sin(t * 7.7));
      tug = 0.7;
    }
    tug = damp(tug, 0, 1.4, dt);
    up = damp(up, want, 1.1, dt);
    const bend = tug * (0.5 + 0.5 * Math.sin(t * 17)) * 0.1;
    g.rotation.x = bend + 0.006 * Math.sin(t * 1.1);
    const ty = tip.y - bend * 1.3,
      by = lerp(-0.02, ty - 0.55, smooth(0.25, 1, up)),
      bz = tip.z + lerp(1.5, 0.02, smooth(0, 1, up)),
      bx = tip.x + 0.1 * Math.sin(t * 0.3);
    for (let i = 0; i < N; i++) {
      const k = i / (N - 1);
      lp[i * 3] = lerp(tip.x, bx, k);
      lp[i * 3 + 1] = lerp(ty, by, k) - (1 - tug) * 0.12 * 4 * k * (1 - k) * (1 - up);
      lp[i * 3 + 2] = lerp(tip.z, bz, k);
    }
    lg.attributes.position.needsUpdate = true;
    boat.visible = up > 0.3;
    boat.position.set(bx, by - 0.12, bz);
    boat.rotation.y = t * 0.8;
    if (tug > 0.6 && w.obj.ripple && up < 0.1 && Math.sin(t * 9) > 0.96) w.obj.ripple(bx, bz, 0.6);
  });
}
