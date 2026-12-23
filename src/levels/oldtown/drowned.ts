// What thirty-five years of water do to a room that somebody keeps: the floor is swept, and nobody can sweep a ceiling.
// Whatever is made of wood, cork, wax or apple has gone up. Cloth would like to. Only the chairs that are meant for you stay down.
import * as THREE from 'three';
import { CAUSTIC, FOG_PARS, mat, U } from '../../gfx/materials';
import { Builder } from '../../gfx/builder';
import { E } from '../../core/engine';
import { clamp, damp, lerp, PI, rng, smooth, TAU, V } from '../../core/util';
import { fishGeo, fishMat } from './air';
import { ink, uv } from './art';
import { brass, cloth, iron, matt, shiny, type Town, wood } from './common';
import { thing } from './carts';
import { letterbox, letterboxes } from './halvorsen';
import { UP } from './lindqvist';
/** cloth that moves, more the further it is from where it is fast (its v = 0) */
export const loose = () => mat('fabric', { side: THREE.DoubleSide, sway: true, rough: 1, key: 'sheet' });
/** a cloth held at its lower edge, 0,0,0, and reaching up */
export function lift(b: Builder, x: number, y: number, z: number, yaw: number, W: number, L: number, c: string, seed = 1, lean = 0.18) {
  b.push().t(x, y, z).ry(yaw);
  b.use(loose(), c);
  b.surf(8, 12, (u, v) => {
    const s = Math.sin(v * 5.2 + seed + u * 1.1);
    return [
      (u - 0.5) * W * (1 - 0.22 * v) + 0.05 * v * Math.sin(v * 4 + seed),
      L * v * (0.97 - 0.03 * s),
      lean * v + 0.09 * v * s + 0.012 * Math.sin(u * 19 + v * 3) * (0.3 + v),
    ];
  });
  b.pop();
}
/** What the water left lying along a wall, from x0,z0 to x1,z1. nx, nz: into the room */
export function slope(b: Builder, y: number, x0: number, z0: number, x1: number, z1: number, nx: number, nz: number, h = 0.26, d = 0.8, seed = 1) {
  const L = Math.hypot(x1 - x0, z1 - z0),
    n = Math.max(4, Math.ceil(L / 0.32)),
    r = rng(seed * 91 + 5),
    a = r() * 9,
    e = r() * 9,
    wave = (u: number) => 0.62 + 0.24 * Math.sin(u * L * 1.3 + a) + 0.16 * Math.sin(u * L * 3.1 + e),
    turn = (x1 - x0) * nz - (z1 - z0) * nx > 0;
  b.use(mat('silt'), '#dccfae');
  b.surf(
    n,
    7,
    (u, v) => {
      const k = wave(u) * smooth(0, 0.12, u) * smooth(0, 0.12, 1 - u) + 0.05,
        t = v * d * (0.45 + 0.8 * k),
        q = (1 - v) ** 2.2;
      return [lerp(x0, x1, u) + nx * t, y + h * k * q - 0.012 * v + 0.004, lerp(z0, z1, u) + nz * t];
    },
    { us: 1, vs: 1, flip: turn },
  );
}
/** the line it stood at for a while, on a wall that runs from x0,z0 to x1,z1 */
export function tide(b: Builder, y: number, x0: number, z0: number, x1: number, z1: number, nx: number, nz: number, h = 0.3) {
  const L = Math.hypot(x1 - x0, z1 - z0),
    n = Math.max(1, Math.round(L / 1.3)),
    u = uv('tide');
  b.use(ink(), '#ffffff');
  const flip = (x1 - x0) * nz - (z1 - z0) * nx > 0;
  for (let i = 0; i < n; i++) {
    const A = [lerp(x0, x1, i / n) + nx * 0.006, lerp(z0, z1, i / n) + nz * 0.006],
      B = [lerp(x0, x1, (i + 1) / n) + nx * 0.006, lerp(z0, z1, (i + 1) / n) + nz * 0.006],
      [p, q] = flip ? [A, B] : [B, A],
      [a, c] = i % 2 ? [u[0], u[2]] : [u[2], u[0]];
    b.quad([p[0], y - h, p[1]], [q[0], y - h, q[1]], [q[0], y, q[1]], [p[0], y, p[1]], [a, u[1], c, u[1], c, u[3], a, u[3]]);
  }
}
/** Light that has come down through the water and up again, on the ceilings. One draw for all of them: [x0, z0, x1, z1, y] */
export function ripples(T: Town, rs: number[][], col = '#86dcc8', k = 0.3) {
  const P: number[] = [],
    I: number[] = [];
  for (const [x0, z0, x1, z1, y] of rs) {
    const n = P.length / 3;
    P.push(x0, y - 0.006, z0, x1, y - 0.006, z0, x1, y - 0.006, z1, x0, y - 0.006, z1);
    I.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  const m = new THREE.ShaderMaterial({
      uniforms: { ...U, uC: { value: new THREE.Color(col).multiplyScalar(k) } } as any,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
      vertexShader: 'varying vec3 vWP;void main(){vec4 q=modelMatrix*vec4(position,1.);vWP=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: `varying vec3 vWP;uniform vec3 uC;uniform float uTime;${FOG_PARS}${CAUSTIC}
     void main(){float c=caus(vWP.xz*.95,uTime*.5)+.35*caus(vWP.zx*1.9+3.,uTime*.62);float f=exp(-length(cameraPosition-vWP)*.07);gl_FragColor=vec4(uC*c*f,1.);}`,
    }),
    me = new THREE.Mesh(g, m);
  me.renderOrder = 2;
  me.name = 'ripples';
  T.w.scene.add(me);
  return me;
}
/* ---------------------------------------------------------------- small things that float */
const WOODS = ['#c8a46c', '#b88a54', '#d2b07c', '#a87c4a'];
/** a clothespin, lying along x */
const pin = (b: Builder, x: number, y: number, z: number, yaw: number, c = '#d2b483') => {
  b.push()
    .t(x, y, z)
    .ry(yaw)
    .rz(PI / 2);
  b.use(wood(), c);
  b.cyl(0, 0.02, 0, 0.0085, 0.0095, 0.045, 7);
  b.sphere(0, 0.072, 0, 0.0105, 0.0105, 0.0105, 7, 5);
  for (const s of [1, -1]) b.box(s * 0.0058, -0.03, 0, 0.0048, 0.055, 0.013);
  b.pop();
};
const apple = (b: Builder, x: number, y: number, z: number, r: number, c: string) => {
  b.use(shiny(), c);
  b.sphere(x, y, z, r, r * 0.9, r, 11, 8);
  b.use(matt(), '#4a3424');
  b.bar(x, y - r * 0.8, z, x + r * 0.1, y - r * 1.25, z, 0.0022, 4);
};
/** a pencil lying along x, its point to +x */
export const pencil = (b: Builder, x: number, y: number, z: number, yaw: number, c = '#d8a63c', L = 0.17) => {
  b.push()
    .t(x, y, z)
    .ry(yaw)
    .rz(-PI / 2);
  b.use(matt(), c);
  b.cyl(0, 0, 0, 0.0042, 0.0042, L, 6);
  b.use(matt(), '#e6cfa4');
  b.cyl(0, L, 0, 0.0042, 0.001, 0.018, 6);
  b.use(matt(), '#b8564a');
  b.cyl(0, -0.012, 0, 0.0044, 0.0044, 0.012, 6);
  b.pop();
};
/** an open umbrella, hanging by its own top: 0,0,0 is the ferrule */
function umbrella(b: Builder, x: number, y: number, z: number, yaw: number, c = '#2f3f4a', tilt = 0.1) {
  b.push().t(x, y, z).ry(yaw).rz(tilt);
  b.use(mat('fabric', { side: THREE.DoubleSide, rough: 0.8, key: 'oldshade' }), c);
  b.surf(
    32,
    6,
    (u, v) => {
      const a = u * TAU,
        rib = Math.abs(Math.cos(a * 4)),
        R = 0.52 * Math.sin((v * PI) / 2) * (0.93 + 0.07 * rib * v);
      return [Math.sin(a) * R, -0.03 - 0.24 * (1 - Math.cos((v * PI) / 2)) - 0.02 * (1 - rib) * v, Math.cos(a) * R];
    },
    { closed: true },
  );
  b.use(iron(), '#6a6a66');
  b.bar(0, 0, 0, 0, -0.74, 0, 0.005, 6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    b.bar(Math.sin(a) * 0.27, -0.09, Math.cos(a) * 0.27, 0, -0.3, 0, 0.0022, 3);
  }
  b.use(wood(), '#7a4a2a');
  b.tube(
    [
      [0, -0.7, 0],
      [0, -0.84, 0],
      [0.03, -0.875, 0],
      [0.06, -0.86, 0],
      [0.065, -0.83, 0],
    ],
    0.0105,
    7,
    true,
  );
  b.pop();
}
/** a chair that has gone up. `how`: on its back, on its side, or standing on its head, which on a ceiling is the right way round */
const high = (b: Builder, x: number, Y: number, z: number, yaw: number, how: 'back' | 'side' | 'feet', c: string, k = 'chair') => {
  b.push();
  if (how === 'back')
    b.t(x, Y - 0.27, z)
      .ry(yaw)
      .rx(-PI / 2 + 0.05);
  else if (how === 'side')
    b.t(x, Y - 0.21, z)
      .ry(yaw)
      .rz(PI / 2 - 0.06);
  else
    b.t(x, Y - 0.004, z)
      .ry(yaw)
      .rx(PI)
      .rz(0.03);
  b.t(0, how === 'feet' ? 0 : -0.48, 0);
  thing(b, k, 0, 0, 0, 0, 0, c);
  b.pop();
};
/** this one lets itself be pulled */
const PULL = 1;
/** something that floats on a thread: `tug()` brings it down as far as a hand, and it goes home again */
function leash(T: Town, g: THREE.Object3D, from: THREE.Vector3, home: THREE.Vector3, down: THREE.Vector3, c: string) {
  const { w } = T,
    s = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 1, 4, 1, true), new THREE.MeshStandardMaterial({ color: c, roughness: 1 })),
    d = V(0, 0, 0);
  s.geometry.translate(0, 0.5, 0);
  w.scene.add(g, s);
  let k = 0,
    left = 0,
    set = false;
  const put = (t: number) => {
    g.position.lerpVectors(home, down, k);
    g.position.x += (0.02 + 0.03 * k) * Math.sin(t * 0.9);
    g.rotation.y = t * 0.12 + k * 5;
    s.position.copy(from);
    d.copy(g.position).sub(from);
    s.scale.y = d.length();
    s.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  };
  w.ups.push((dt, t) => {
    const e = E.cam.position;
    g.visible = s.visible = Math.hypot(e.x - home.x, e.z - home.z) < 13 && Math.abs(e.y - home.y) < 4;
    if (set && !g.visible) return;
    left -= dt;
    const was = k;
    k = damp(k, left > 0 ? 1 : 0, left > 0 ? 5 : 1.2, dt);
    if (set && Math.abs(was - k) < 1e-5 && k < 0.001 && !(t % 0.2 < dt)) return;
    set = true;
    put(t);
  });
  return () => (left = 2.2);
}
/** threads from a basket to the spools that were in it */
function spools(b: Builder, Y: number, from: [number, number, number], x: number, z: number, n = 13) {
  const r = rng(51),
    cs = [
      '#c8432c',
      '#e0a93c',
      '#3f7a9a',
      '#5a8a4a',
      '#efe4cc',
      '#8a4a6a',
      '#d8784a',
      '#4a5a8a',
      '#a8b85a',
      '#6a3a34',
      '#e8c8a8',
      '#3a6a5a',
      '#c89ab0',
    ];
  for (let i = 0; i < n; i++) {
    if (i === PULL) continue;
    const a = i * 2.4,
      R = 0.17 * Math.sqrt(i + 0.4),
      X = x + Math.cos(a) * R,
      Z = z + Math.sin(a) * R * 0.8,
      c = cs[i % cs.length];
    b.push()
      .t(X, Y - 0.052, Z)
      .ry(r() * TAU);
    if (r() < 0.35)
      b.t(0, 0.03, 0)
        .rz(PI / 2)
        .t(0, -0.025, 0);
    b.use(wood(), '#d2b483');
    b.cyl(0, 0, 0, 0.019, 0.019, 0.006, 12);
    b.cyl(0, 0.044, 0, 0.019, 0.019, 0.006, 12);
    b.use(matt(), c);
    b.cyl(0, 0.006, 0, 0.0155, 0.0155, 0.038, 12);
    b.pop();
    const p: number[][] = [];
    for (let j = 0; j <= 9; j++) {
      const t = j / 9,
        s = Math.sin(t * PI);
      p.push([
        lerp(from[0], X, t ** 1.5) + 0.05 * s * Math.sin(i * 1.9),
        lerp(from[1], Y - 0.04, t),
        lerp(from[2], Z, t ** 1.5) + 0.05 * s * Math.cos(i * 2.3),
      ]);
    }
    b.use(matt(), c);
    b.tube(p, 0.0013, 3, false);
  }
}
/** grass that has found the gap between two boards. There are three places in the whole town where nobody has pulled it out */
function blades(b: Builder, x: number, y: number, z: number, n: number, h: number, seed = 1) {
  const r = rng(seed * 13 + 1);
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      H = h * r.r(0.5, 1),
      W = r.r(0.012, 0.02),
      ph = r() * 6;
    b.push()
      .t(x + r.r(-0.02, 0.02) + (i - n / 2) * 0.045, y, z + r.r(-0.015, 0.015))
      .ry(a);
    b.use(loose(), r.pick(['#6f9a5a', '#5c8a56', '#86a85e']));
    b.surf(1, 9, (u, v) => [(u - 0.5) * W * (1 - v * v * 0.9), H * v, 0.1 * v * v + 0.03 * Math.sin(v * 7 + ph)]);
    b.pop();
  }
}
/** everything that has gone wrong, gently, with the Lindqvists' downstairs */
export function lindAdrift(T: Town, b: Builder) {
  const { y, H, wp } = T,
    Y = y + H,
    r = rng(1951),
    ch = '#a8784a';
  /* the line on the paper, and what lies under it */
  const h = y + 0.63;
  for (const [x0, z0, x1, z1, nx, nz] of [
    [-17.42, -30.42, -8.58, -30.42, 0, 1],
    [-17.42, -30.42, -17.42, -28.1, 1, 0],
    [-8.58, -30.42, -8.58, -27.08, -1, 0],
    [-10.9, -27.08, -8.58, -27.08, 0, -1],
    [-17.42, -26.92, -12.55, -26.92, 0, 1],
    [-10.85, -26.92, -8.58, -26.92, 0, 1],
    [-17.42, -25.08, -13.45, -25.08, 0, -1],
    [-11.95, -25.08, -8.58, -25.08, 0, -1],
    [-17.42, -24.92, -13.45, -24.92, 0, 1],
    [-11.95, -24.92, -8.58, -24.92, 0, 1],
    [-17.42, -24.92, -17.42, -21.58, 1, 0],
    [-8.58, -24.92, -8.58, -21.58, -1, 0],
    [-17.42, -21.58, -8.58, -21.58, 0, -1],
  ])
    tide(b, h, x0, z0, x1, z1, nx, nz);
  slope(b, y, -11.6, -30.42, -8.58, -30.42, 0, 1, 0.3, 0.95, 3);
  slope(b, y, -8.58, -30.42, -8.58, -28.9, -1, 0, 0.26, 0.7, 4);
  slope(b, y, -17.42, -30.42, -16.3, -30.42, 0, 1, 0.16, 0.6, 5);
  slope(b, y, -8.58, -24.92, -8.58, -21.58, -1, 0, 0.24, 0.8, 6);
  slope(b, y, -13.9, -21.58, -8.58, -21.58, 0, -1, 0.3, 0.9, 7);
  slope(b, y, -17.42, -25.08, -16.95, -25.08, 0, -1, 0.12, 0.4, 8);
  /* parlour: a stool, a box, and a fan of thread */
  thing(b, 'basket', -11.35, y, -30.05, 0.4, 0, '#d8c49a');
  spools(b, Y, [-11.35, y + 0.33, -30.05], -11.9, -29.2);
  const one = new Builder(),
    sp = new THREE.Group();
  one.use(wood(), '#d2b483');
  one.cyl(0, 0, 0, 0.019, 0.019, 0.006, 12);
  one.cyl(0, 0.044, 0, 0.019, 0.019, 0.006, 12);
  one.use(matt(), '#e0a93c');
  one.cyl(0, 0.006, 0, 0.0155, 0.0155, 0.038, 12);
  one.build(sp);
  T.w.obj.spool = {
    p: V(-11.35, y + 0.95, -29.85),
    tug: leash(
      T,
      sp,
      V(-11.35, y + 0.33, -30.05),
      V(-11.9 + Math.cos(2.4) * 0.2, Y - 0.052, -29.2 + Math.sin(2.4) * 0.16),
      V(-11.5, y + 1.35, -29.7),
      '#e0a93c',
    ),
  };
  high(b, -15.9, Y, -29.0, 0.5, 'side', wp('#7a4c2c'));
  b.push()
    .t(-9.4, Y - 0.17, -29.7)
    .ry(0.7)
    .rz(PI + 0.06);
  b.use(wood(), wp('#8a5a34'));
  b.box(0, -0.16, 0, 0.42, 0.16, 0.3, { r: 0.01 });
  b.use(brass(), '#c8a45a');
  b.box(0, -0.075, 0.151, 0.05, 0.03, 0.004);
  b.pop();
  // drawers, one inside out
  for (const [x, z, a, q] of [
    [-13.6, -28.55, 0.4, 0],
    [-14.35, -29.35, -0.7, 1],
  ]) {
    b.push()
      .t(x, Y - 0.13, z)
      .ry(a)
      .rx(q ? PI - 0.05 : 0.05);
    if (q) b.t(0, -0.12, 0);
    b.use(wood(), wp('#9a6a3c'));
    b.box(0, 0, 0, 0.44, 0.012, 0.36);
    for (const s of [1, -1]) {
      b.box(s * 0.214, 0, 0, 0.012, 0.11, 0.36);
      b.box(0, 0, s * 0.174, 0.44, 0.11, 0.012);
    }
    b.use(brass(), '#c8a45a');
    b.sphere(0, 0.055, 0.19, 0.014, 0.014, 0.014, 7, 5);
    b.pop();
  }
  // what the settee and its chair wear on their backs
  lift(b, -15.74, y + 0.95, -30.14, 0, 0.36, 0.42, '#efe8d4', 1);
  lift(b, -14.9, y + 0.95, -30.14, 0, 0.36, 0.42, '#efe8d4', 2.4);
  lift(b, -9.86, y + 1.0, -28.5, -PI / 2 - 0.3, 0.34, 0.44, '#efe8d4', 4);
  /* the hall: hats, a cane, two umbrellas */
  umbrella(b, -10.35, Y - 0.005, -26.25, 0.4, '#2f3f4a', 0.12);
  umbrella(b, -15.4, Y - 0.005, -25.75, 1.9, '#8a3f34', -0.1);
  b.push()
    .t(-11.4, Y - 0.105, -25.55)
    .rx(PI - 0.1)
    .rz(0.08);
  b.use(matt(), '#dcc48c');
  b.lathe(
    0,
    -0.1,
    0,
    [
      [0.17, 0],
      [0.172, 0.006],
      [0.095, 0.01],
      [0.092, 0.085],
      [0.001, 0.09],
    ],
    22,
  );
  b.use(matt(), '#a83a2c');
  b.cyl(0, -0.088, 0, 0.0965, 0.0945, 0.03, 22, { cap: false });
  b.pop();
  b.use(wood(), '#6a4428');
  b.tube(
    [
      [-14.3, Y - 0.02, -26.35],
      [-13.5, Y - 0.018, -26.2],
      [-13.42, Y - 0.03, -26.15],
      [-13.42, Y - 0.06, -26.1],
      [-13.48, Y - 0.075, -26.12],
    ],
    0.012,
    7,
    true,
  );
  /* the kitchen: chairs, apples, and a flight of clothespins */
  high(b, -10.0, Y, -22.6, 0.9, 'back', wp(ch));
  high(b, -15.4, Y, -24.0, -0.5, 'side', wp(ch));
  high(b, -9.35, Y, -24.2, 2.5, 'feet', wp(ch));
  // in a V, and somebody at the point of it who seems to know the way: out through the window
  for (let i = 0; i < 29; i++) {
    const row = Math.ceil(i / 2),
      s = i % 2 ? 1 : -1,
      yaw = -1.18,
      dx = Math.cos(yaw),
      dz = -Math.sin(yaw),
      q = row * 0.12;
    pin(
      b,
      -12.1 - dx * q * 0.92 + s * dz * row * 0.062,
      Y - 0.0125,
      -22.5 - dz * q * 0.92 - s * dx * row * 0.062,
      yaw + r.r(-0.07, 0.07),
      r.pick(WOODS),
    );
  }
  // a bushel of them, bought on the last Saturday
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4,
      R = 0.085 * Math.sqrt(i),
      q = r.r(0.032, 0.04);
    apple(
      b,
      -8.98 + Math.cos(a) * R * 0.62,
      Y - q - 0.002 - (i > 14 ? 0.05 : 0),
      -22.3 + Math.sin(a) * R,
      q,
      r.pick(['#b8322a', '#c8442c', '#d0782f', '#a82a2c']),
    );
  }
  // a board, a rolling pin, a bowl, three spoons
  b.push().t(-13.3, Y, -23.9).ry(0.5);
  b.use(wood(), '#c8a06a');
  b.box(0, -0.022, 0, 0.3, 0.02, 0.44, { r: 0.008 });
  b.pop();
  b.push()
    .t(-14.1, Y - 0.034, -22.9)
    .ry(0.9)
    .rx(PI / 2);
  b.use(wood(), '#d2a972');
  b.cyl(0, -0.13, 0, 0.031, 0.031, 0.26, 12);
  b.cyl(0, -0.21, 0, 0.011, 0.014, 0.08, 8);
  b.cyl(0, 0.13, 0, 0.014, 0.011, 0.08, 8);
  b.pop();
  b.push()
    .t(-16.35, Y - 0.005, -23.1)
    .rz(PI);
  b.use(wood(), '#a8744a');
  b.lathe(
    0,
    0,
    0,
    [
      [0.05, 0],
      [0.12, 0.04],
      [0.15, 0.09],
      [0.142, 0.09],
      [0.11, 0.046],
      [0.001, 0.02],
    ],
    20,
  );
  b.pop();
  for (const [x, z, a] of [
    [-13.9, -23.3, 0.3],
    [-11.3, -23.95, 2.1],
    [-14.75, -23.35, 1.2],
  ]) {
    b.push()
      .t(x, Y - 0.013, z)
      .ry(a)
      .rz(PI / 2);
    b.use(wood(), '#c8a46c');
    b.cyl(0, 0, 0, 0.0085, 0.0085, 0.28, 6);
    b.sphere(0, 0.31, 0, 0.011, 0.045, 0.029, 8, 6);
    b.pop();
  }
  // an apron on its nail, trying the other direction
  lift(b, -8.63, y + 1.35, -22.35, -PI / 2, 0.42, 0.78, '#c87a5a', 3, 0.22);
  blades(b, -17.0, y, -24.55, 7, 0.55, 2);
  blades(b, -8.95, y, -25.35, 5, 0.42, 5);
}
/** school: one pencil over every desk, where it was let go. The world is up there too */
export function schoolAdrift(T: Town, b: Builder, seats: [number, number][]) {
  const { y } = T,
    Y = y + 3.4,
    r = rng(13);
  seats.forEach(([x, z], i) =>
    pencil(b, x + 0.22, Y - 0.0046, z + r.r(-0.1, 0.1), PI / 2 + r.r(-0.35, 0.35), ['#d8a63c', '#c8543c', '#5a8a7a'][i % 3], r.r(0.09, 0.18)),
  );
  for (const [x, z, a] of [
    [16.2, -4.4, 0.5],
    [11.8, -1.9, 1.9],
  ]) {
    b.use(wood(), '#d8b878');
    b.push()
      .t(x, Y - 0.006, z)
      .ry(a);
    b.box(0, 0, 0, 0.3, 0.005, 0.03);
    b.pop();
  }
  b.use(wood(), '#a87c4a');
  b.bar(15.0, Y - 0.012, -2.6, 16.2, Y - 0.012, -2.9, 0.0095, 7);
  // a globe is hollow
  b.push()
    .t(17.15, Y - 0.19, -4.15)
    .rx(PI - 0.12)
    .rz(0.2);
  b.use(shiny(), '#4a86a0');
  b.sphere(0, 0, 0, 0.17, 0.17, 0.17, 24, 16);
  b.use(matt(), '#a8a05a');
  for (const [a, e, w, h] of [
    [0.3, 0.55, 0.62, 0.42],
    [0.75, -0.25, 0.32, 0.5],
    [2.3, 0.5, 1.0, 0.45],
    [2.0, -0.05, 0.42, 0.48],
    [3.9, -0.45, 0.4, 0.26],
    [3.2, 0.62, 0.5, 0.3],
  ])
    b.surf(
      8,
      8,
      (u, v) => {
        const q = u * TAU,
          k = v * (1 + 0.16 * Math.sin(q * 3 + a * 5) + 0.1 * Math.sin(q * 5)),
          th = a + Math.cos(q) * w * 0.5 * k,
          ph = e + Math.sin(q) * h * 0.5 * k;
        return [Math.cos(ph) * Math.cos(th) * 0.1716, Math.sin(ph) * 0.1716, Math.cos(ph) * Math.sin(th) * 0.1716];
      },
      { closed: true },
    );
  b.use(brass(), '#c8a45a');
  const ar: number[][] = [];
  for (let i = 0; i <= 14; i++) ar.push([0, Math.cos((i / 14) * PI) * 0.19, Math.sin((i / 14) * PI) * 0.19]);
  b.tube(ar, 0.006, 6, true);
  b.use(wood(), '#6a4428');
  b.cyl(0, -0.3, 0, 0.09, 0.07, 0.03, 16);
  b.cyl(0, -0.28, 0, 0.014, 0.014, 0.1, 8);
  b.pop();
  slope(b, y, 8.58, 1.92, 8.58, -1.3, 1, 0, 0.26, 0.8, 11);
  slope(b, y, 12.0, -5.92, 15.4, -5.92, 0, 1, 0.24, 0.8, 12);
  slope(b, y, 18.42, 1.92, 18.42, -0.4, -1, 0, 0.24, 0.7, 13);
  const h = y + 0.72;
  tide(b, h, 8.58, -2.7, 8.58, -5.92, 1, 0);
  tide(b, h, 8.58, 1.92, 8.58, -1.3, 1, 0);
  tide(b, h, 8.58, -5.92, 18.42, -5.92, 0, 1);
  tide(b, h, 18.42, -5.92, 18.42, 1.92, -1, 0);
  tide(b, h, 8.58, 1.92, 16.6, 1.92, 0, -1);
}
/** the church: candles float too */
export function churchAdrift(T: Town, b: Builder, H: number) {
  const { y } = T,
    Y = y + H - 0.03,
    r = rng(39);
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      R = 0.42 * Math.sqrt(i + 0.3),
      l = r.r(0.09, 0.17),
      x = Math.cos(a) * R * 1.5,
      z = 43.6 + Math.sin(a) * R * 1.2;
    b.use(matt(), '#efe8d2');
    b.cyl(x, Y - l, z, 0.0155, 0.0155, l, 9);
    b.use(matt(), '#2a2420');
    b.bar(x, Y - l, z, x + 0.003, Y - l - 0.014, z, 0.0012, 3);
  }
  // the plate that went round on Sundays, and two sticks
  b.push()
    .t(1.7, Y - 0.05, 38.1)
    .rx(PI + 0.1);
  b.use(wood(), '#8a5a34');
  b.lathe(
    0,
    0,
    0,
    [
      [0.09, 0],
      [0.16, 0.035],
      [0.15, 0.04],
      [0.085, 0.012],
      [0.001, 0.012],
    ],
    20,
  );
  b.pop();
  for (const [x, z, a] of [
    [-2.4, 36.9, 0.7],
    [2.7, 41.0, 2.2],
  ]) {
    b.push()
      .t(x, Y - 0.013, z)
      .ry(a);
    b.use(wood(), '#5a3a22');
    b.tube(
      [
        [0, 0, 0],
        [0.78, 0, 0],
        [0.85, -0.02, 0],
        [0.86, -0.06, 0],
        [0.81, -0.08, 0],
      ],
      0.011,
      7,
      true,
    );
    b.pop();
  }
  // the cloth on the table
  lift(b, 0.62, y + 1.17, 46.35, 0, 0.5, 0.62, '#efe8d8', 1.2, -0.2);
  slope(b, y, -4.92, 33.5, -1.5, 33.5, 0, 1, 0.26, 0.9, 21);
  slope(b, y, 4.92, 33.5, 4.92, 35.6, -1, 0, 0.24, 0.8, 22);
  slope(b, y, -4.92, 46.2, -4.92, 47.9, 1, 0, 0.3, 0.8, 23);
  const h = y + 0.86;
  tide(b, h, -4.92, 33.48, -4.92, 47.9, 1, 0);
  tide(b, h, 4.92, 33.48, 4.92, 47.9, -1, 0);
  tide(b, h, -4.92, 47.9, 4.92, 47.9, 0, -1);
}
/* ---------------------------------------------------------------- one small live thing in every room */
interface Home {
  /** the middle of where they live; nothing moves while the camera is further away than `far` */
  c: [number, number, number];
  far: number;
  n: number;
  size: number;
  /** place number i at time t: puts its position into p and where it looks into q. `near` 0..1: how close you are */
  f(i: number, t: number, p: THREE.Vector3, q: THREE.Vector3, near: number): void;
  /** from how close `near` counts */
  shy?: number;
}
/** sunfish in a cage whose door is open, a perch in the oven, a class of thirteen, and whoever goes round the lamp in the church window */
export function dwellers(T: Town, seats: { counter?: THREE.Vector3; board: THREE.Vector3 }) {
  const { w, y } = T,
    hs: Home[] = [
      // the cage in the parlour
      {
        c: [-9.1, y + 1.4, -27.55],
        far: 12,
        n: 3,
        size: 0.085,
        f(i, t, p, q) {
          const a = t * (0.5 + i * 0.13) + i * 2.1;
          p.set(0.085 * Math.cos(a), 0.05 * Math.sin(t * 0.4 + i * 2) + i * 0.05 - 0.05, 0.085 * Math.sin(a));
          q.set(p.x - Math.sin(a), p.y, p.z + Math.cos(a));
        },
      },
      // the oven. It comes out as far as its gills, and goes in again when somebody is hungry
      {
        c: [-16.83, y + 0.5, -23.7],
        far: 11,
        n: 1,
        size: 0.3,
        shy: 1.7,
        f(_, t, p, q, near) {
          p.set(0.13 - 0.3 * near + 0.016 * Math.sin(t * 0.8), 0.012 * Math.sin(t * 1.3), 0.02 * Math.sin(t * 0.5));
          q.set(p.x + 1, p.y + 0.02 * Math.sin(t * 0.7), p.z + 0.16 * Math.sin(t * 0.35));
        },
      },
      // between the threads of the paper boats
      {
        c: [-10.7, UP + 1.35, -28.75],
        far: 9,
        n: 12,
        size: 0.075,
        shy: 1.3,
        f(i, t, p, q, near) {
          const s = t * 0.22 + i * 0.075,
            g = (u: number, o: THREE.Vector3) =>
              o.set(1.25 * Math.sin(u * 1.3), 0.3 * Math.sin(u * 2.1) + 0.05 * Math.sin(i * 5), 0.95 * Math.sin(u * 0.9 + 1));
          g(s + 0.05, q);
          g(s, p);
          p.x += 0.07 * Math.sin(i * 3.7);
          p.z += 0.07 * Math.cos(i * 4.3);
          p.y += near * 0.35;
          q.x += 0.07 * Math.sin(i * 3.7);
          q.z += 0.07 * Math.cos(i * 4.3);
          q.y += near * 0.35;
        },
      },
      // in the bath, going round it the long way
      {
        c: [-14.05, UP + 0.4, -29.9],
        far: 8,
        n: 1,
        size: 0.21,
        f(_, t, p, q) {
          const a = t * 0.33;
          p.set(0.44 * Math.cos(a), 0.02 * Math.sin(t * 0.9), 0.15 * Math.sin(a));
          q.set(p.x - 0.44 * Math.sin(a), p.y, p.z + 0.15 * Math.cos(a));
        },
      },
      // thirteen, in rows, facing the board. Come closer than an arm's length and class is over for a minute
      {
        c: [seats.board.x - 1.15, y + 1.5, seats.board.z],
        far: 16,
        n: 13,
        size: 0.13,
        shy: 1.6,
        f(i, t, p, q, near) {
          const row = i < 4 ? 0 : i < 8 ? 1 : 2,
            k = row === 2 ? i - 8 : i % 4,
            m = row === 2 ? 5 : 4,
            a = i * 2.4 + t * 1.5;
          p.set(
            -row * 0.42 + 0.02 * Math.sin(t * 0.9 + i * 2),
            0.03 * Math.sin(t * 0.7 + i) + 0.09 * row,
            (k - (m - 1) / 2) * 0.44 + 0.02 * Math.cos(t * 0.6 + i),
          );
          p.x += near * 1.4 * Math.cos(a);
          p.z += near * 1.6 * Math.sin(a);
          p.y += near * (0.5 + 0.3 * Math.sin(i * 1.7));
          q.set(
            p.x + 1 - near * (1 + Math.sin(a)),
            p.y + 0.12 * (i === 9 ? Math.sin(t * 0.3) : 0),
            p.z + (i === 9 ? 1.4 * smooth(0.2, 0.9, Math.sin(t * 0.23)) : 0) + near * Math.cos(a),
          );
        },
      },
      // nine of them, round the lamp in the coloured window, because there is nobody else to do it
      {
        c: [0, y + 3.05, 47.3],
        far: 26,
        n: 9,
        size: 0.15,
        f(i, t, p, q) {
          const a = t * (0.32 + 0.03 * (i % 4)) + (i / 9) * TAU,
            R = 0.55 + 0.16 * Math.sin(i * 2.7) + 0.05 * Math.sin(t * 0.6 + i);
          p.set(R * Math.cos(a), R * Math.sin(a) * 0.95, 0.12 * Math.sin(a * 2 + i));
          q.set(p.x - Math.sin(a), p.y + Math.cos(a) * 0.95, p.z);
        },
      },
      // under the bell, quite still, looking up
      {
        c: [0.3, y + 3.6, 31.4],
        far: 13,
        n: 1,
        size: 0.34,
        f(_, t, p, q) {
          p.set(0.04 * Math.sin(t * 0.21), 0.05 * Math.sin(t * 0.4), 0.05 * Math.cos(t * 0.17));
          q.set(p.x - 0.35 + 0.1 * Math.sin(t * 0.11), p.y + 0.3, p.z - 0.6);
        },
      },
    ];
  // Halvorsen's: ten of them have taken over the post. Every now and then one is sorted into another hole, and it is the wrong one
  const all = letterboxes(),
    box = (i: number, n: number) => {
      const h = (i * 53 + n * 71 + ((i * n) % 7) * 19) % 178;
      return letterbox(h < 126 ? h : h + 36).sub(all);
    };
  hs.push({
    c: [all.x, all.y, all.z],
    far: 9,
    n: 10,
    size: 0.085,
    shy: 1.15,
    f(i, t, p, q, near) {
      const T = 7 + ((i * 3.7) % 6),
        u = t / T + i * 0.37,
        n = Math.floor(u),
        s = smooth(0, 1, clamp(((u - n) * T) / 1.5)),
        a = box(i, n),
        b = box(i, n + 1);
      p.lerpVectors(a, b, s);
      const out = Math.sin(PI * s);
      p.z += 0.3 * out + 0.012 * Math.sin(t * 2.1 + i) - 0.1 * near * (1 - out);
      if (out > 0.02) q.lerpVectors(a, b, Math.min(1, s + 0.1)).setZ(q.z + 0.3 * Math.sin(PI * Math.min(1, s + 0.1)));
      else q.copy(p).setZ(p.z + 1);
    },
  });
  const k = seats.counter;
  if (k)
    hs.push({
      c: [k.x, k.y, k.z],
      far: 12,
      n: 5,
      size: 0.07,
      f(i, t, p, q) {
        const a = t * (0.3 + 0.05 * i) + i * 1.3;
        p.set(0.1 * Math.sin(a), 0.05 * Math.sin(a * 1.7 + i) + (i % 2) * 0.05, 0.55 * Math.cos(a * 0.8 + i));
        q.set(p.x + 0.1 * Math.cos(a), p.y, p.z - 0.44 * Math.sin(a * 0.8 + i));
      },
    });
  const N = hs.reduce((a, h) => a + h.n, 0),
    me = new THREE.InstancedMesh(fishGeo(), fishMat(false), N),
    o = new THREE.Object3D(),
    p = V(0, 0, 0),
    q = V(0, 0, 0),
    near = hs.map(() => 0);
  me.frustumCulled = false;
  me.name = 'dwellers';
  o.position.set(0, -60, 0);
  o.updateMatrix();
  for (let i = 0; i < N; i++) me.setMatrixAt(i, o.matrix);
  w.scene.add(me);
  w.obj.dwellers = me;
  w.ups.push((dt, t) => {
    const e = E.cam.position,
      pl = E.world === w && E.player?.a ? E.player.pos : e;
    let n = 0,
      any = false;
    hs.forEach((h, j) => {
      const d = Math.min(Math.hypot(e.x - h.c[0], e.y - h.c[1], e.z - h.c[2]), Math.hypot(pl.x - h.c[0], pl.y + 1 - h.c[1], pl.z - h.c[2]));
      if (d > h.far) {
        n += h.n;
        return;
      }
      any = true;
      const want = h.shy ? clamp(1 - (d - h.shy) / 0.5) : 0;
      near[j] = damp(near[j], want, want > near[j] ? 4 : 0.7, dt);
      for (let i = 0; i < h.n; i++, n++) {
        h.f(i, t, p, q, near[j]);
        o.position.set(h.c[0] + p.x, h.c[1] + p.y, h.c[2] + p.z);
        o.lookAt(h.c[0] + q.x, h.c[1] + q.y, h.c[2] + q.z);
        o.scale.setScalar(h.size * (0.9 + 0.2 * Math.abs(Math.sin(i * 7.7))));
        o.updateMatrix();
        me.setMatrixAt(n, o.matrix);
      }
    });
    me.visible = any;
    if (any) me.instanceMatrix.needsUpdate = true;
  });
}
