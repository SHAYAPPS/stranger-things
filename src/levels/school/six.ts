// The sixth grade: dark on Tuesday, because of a filmstrip, and because of the boats on the lake.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { cone, motes } from '../../gfx/fx';
import { canvas, clamp, damp, PI, rng, TAU } from '../../core/util';
import type { World } from '../../core/world';
import { E } from '../../core/engine';
import * as N from '../../kit/int';
import { type Ctx, H, SIX_SEATS, SIXTH } from './plan';
import type { Skin } from './shell';
import { wallM } from './corridor';
import * as T from './stuff';
import { FRAMES } from './frames';
export const SIXW: Skin = {
  c: '#e6dfc8',
  get m() {
    return wallM();
  },
  low: '#7d94a0',
  lh: 1.12,
  cap: '#4a5a62',
  base: '#2c3236',
};
/** the picture on the pull-down screen and the lamp behind it */
export interface Strip {
  /** width and height of the picture in metres */
  size: [number, number];
  /** middle of the screen, and the front of the lens */
  at: THREE.Vector3;
  lens: THREE.Vector3;
  /** 0 to 3: one of the four frames that are always there; or any canvas or texture (4:3) */
  frame(f: number | HTMLCanvasElement | THREE.Texture): void;
  /** a moth made with two hands: 'hands', then 'alone' (it stays a little longer than it should), then 'off' */
  moth: ReturnType<typeof shadowMoth>;
  /** the lamp of the projector */
  on(yes: boolean): void;
  /** hold something in the beam: put it here and it throws a real shadow. x and y from -1 to 1 */
  inBeam(x: number, y: number, d?: number): THREE.Vector3;
  lit: boolean;
  mesh: THREE.Mesh;
}
const [X0, Z0, X1, Z1] = SIXTH,
  MID = 4.1;
export function sixth(c: Ctx) {
  const { w, art, mon } = c;
  const see = (p: THREE.Vector3) => {
    const inside = p.x > X0 && p.x < X1 && p.z > 0 && p.z < Z1,
      door = c.doors.six;
    return inside || (p.z <= 0.1 && p.z > -3.4 && Math.abs(p.x + 9.8) < (door?.isOpen ? 9 : 3.6)) || (p.z > Z1 && p.x < X1 + 6);
  };
  c.area('six', see, (b) => {
    const r = rng(6);
    b.cast = mon;
    SIX_SEATS.forEach(([x, z], i) => {
      T.at(b, x, 0, z, -PI / 2, () => {
        T.desk(b, i + 2);
        b.solid(0, 0, 0.42, 0.6, 0.72, 0.42, { nocam: true });
        b.solid(0, 0, 0, 0.36, 0.5, 0.36, { nocam: true });
      });
    });
    /* the board runs the whole width of the front wall */
    T.at(b, X0 + 0.005, 0, MID + 0.35, PI / 2, () => {
      art.hang(b, 'bb6', 0, 1.62, 0.014, 6, 1.2);
      b.use(T.wd(), '#9a6a38');
      for (const y of [0.985, 2.225]) b.box(0, y, 0.014, 6.14, 0.05, 0.036);
      for (const s of [1, -1]) b.box(s * 3.03, 1, 0.014, 0.06, 1.24, 0.036);
      b.box(0, 0.96, 0.06, 6, 0.022, 0.09);
      b.use(T.pnt(), '#efeadc');
      for (let i = 0; i < 5; i++) b.bar(-2.6 + i * 0.19, 0.99, 0.06, -2.52 + i * 0.19, 0.99, 0.055, 0.006, 5);
      b.use(T.cloth(), '#4a4a44');
      b.box(-1.5, 0.982, 0.06, 0.14, 0.045, 0.05, { r: 0.01 });
      art.hang(b, 'clock', -0.35, 2.62, 0.028, 0.32);
      b.push().t(-0.35, 2.62, 0);
      T.hands(b, 9, 3, 0.16);
      b.pop();
      b.push().t(2.55, 2.42, 0);
      T.speaker(b);
      b.pop();
    });
    /* Mr. Tervo's desk, in the corner where he can see all of them and the lake */
    T.at(b, -16.15, 0, 7.05, PI / 2, () => {
      T.bigDesk(b, { col: '#6f7c74' });
      T.heap(b, 5, '#f0ead8', 3);
      b.push().t(-0.45, 0.735, 0.02);
      T.heap(b, 6, '#f0ead8', 3);
      b.pop();
      /* a mug that says nothing, a thermos, a bell nobody rings */
      b.use(T.china(), '#e8e0cc');
      b.cyl(0.5, 0.735, 0.1, 0.036, 0.04, 0.09, 12);
      b.use(T.pnt(), '#3f6a4a');
      b.cyl(0.28, 0.735, 0.2, 0.05, 0.05, 0.24, 12);
      b.col('#c8c0a8');
      b.cyl(0.28, 0.975, 0.2, 0.046, 0.038, 0.06, 12);
      art.lay(b, 'can', 0.05, 0.737, 0.12, 0.2, 0.3);
    });
    T.at(b, -16.85, 0, 7.05, PI / 2, () => T.woodChair(b, '#8a5a34'));
    /* shelf along the corridor wall: atlases, the globe, a tank that is waiting */
    T.at(b, -13.1, 0, Z0 + 0.2, 0, () => {
      b.use(T.wd(), '#b98a50');
      b.box(0, 0, 0, 4.2, 0.06, 0.34);
      b.box(0, 0.4, 0, 4.2, 0.024, 0.34);
      b.box(0, 0.78, 0, 4.24, 0.03, 0.37, { r: 0.008 });
      b.box(0, 0, -0.165, 4.2, 0.78, 0.012);
      for (let i = 0; i <= 4; i++) b.box(-2.09 + i * 1.045, 0, 0, 0.026, 0.78, 0.34);
      for (let k = 0; k < 8; k++) {
        const y = k < 4 ? 0.06 : 0.424,
          x = -2.04 + (k % 4) * 1.045;
        if (k === 5) continue;
        T.row(b, x + 0.03, x + 0.98 - (k % 3) * 0.12, y, 0.02, k + 2);
      }
      b.solid(0, 0, 0, 4.2, 0.8, 0.36, { nocam: true });
      /* the tank: gravel, a castle, water, and nobody in it */
      b.use(T.wd(), '#3a3a34');
      b.box(-1.55, 0.81, 0, 0.6, 0.02, 0.3);
      b.box(-1.55, 1.15, 0, 0.6, 0.016, 0.3);
      b.use(mat('pebbles', { key: 'gravel' }), '#e8b8a0');
      b.box(-1.55, 0.83, 0, 0.56, 0.04, 0.26);
      b.use(T.pnt(), '#a8a090');
      b.box(-1.68, 0.87, 0.02, 0.1, 0.1, 0.08);
      for (const q of [-1, 1]) b.cyl(-1.68 + q * 0.05, 0.87, 0.02, 0.022, 0.02, 0.15, 7);
      b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.3, env: 1.6, key: 'tank' }), '#8ab4b0');
      b.box(-1.55, 0.85, 0, 0.58, 0.3, 0.28);
    });
    T.at(b, 0, 0, Z0 + 0.004, 0, () => {
      /* reports, a map, a vote */
      ['rep0', 'rep1', 'rep2', 'rep3'].forEach((n, i) => {
        b.push()
          .t(-12.05 + i * 0.4, 1.62 + (i % 2) * 0.05, 0.002)
          .rz(r.r(-0.03, 0.03));
        art.hang(b, n, 0, 0, 0, 0.35);
        b.pop();
      });
      art.hang(b, 'lakes', -13.7, 1.78, 0.012, 1.25);
      art.hang(b, 'fish', -14.95, 1.36, 0.004, 0.4);
      b.use(T.pnt(), '#e8e0cc');
      b.box(-10.52, 1.1, 0.006, 0.08, 0.13, 0.012);
      b.col('#c8bfa4');
      b.box(-10.52, 1.15, 0.016, 0.016, 0.03, 0.012);
    });
    /* the radiator and what dries on it */
    for (const x of [-15.9, -13, -10.1]) T.at(b, x, 0, Z1 - 0.13, PI, () => T.radiator(b, 24, 0.66));
    const M: [number, string, string, number][] = [
      [-13.62, '#b8402f', '#e8e0cc', 0.2],
      [-13.46, '#b8402f', '#e8e0cc', -0.3],
      [-13.2, '#2f4f6e', '#c8a03a', 0.1],
      [-13.0, '#3f5f48', '#e8e0cc', -0.5],
      [-12.78, '#c8953a', '#5a3a2a', 0.4],
      [-12.6, '#6a4a6e', '#e8e0cc', 0],
      [-12.42, '#6a4a6e', '#e8e0cc', -0.2],
      [-10.4, '#28384a', '#c8c0b0', 0.3],
    ];
    for (const [x, a, d, y] of M) T.at(b, x, 0.662, Z1 - 0.13, PI + y, () => T.mitten(b, a, d));
    b.use(T.cloth(), '#8a8f94');
    b.surf(
      3,
      8,
      (u, v) => [-13.32 + (u - 0.5) * 0.1, 0.68 - Math.max(0, v - 0.35) * 0.6, Z1 - 0.1 - Math.min(v, 0.35) * 0.4 - (v > 0.35 ? 0.01 : 0)],
      { flip: true },
    );
    // ---- the front: a flag on a stick would be too easy. A coat tree with Mr. Tervo's hat
    b.use(T.wd(), '#5a3a22');
    b.cyl(-17.25, 0, 7.72, 0.13, 0.12, 0.03, 12);
    b.cyl(-17.25, 0, 7.72, 0.022, 0.016, 1.75, 8);
    T.at(b, -17.25, 1.62, 7.68, PI * 0.8, () => T.coat(b, '#5a5244', { L: 0.95, W: 0.2, seed: 8 }));
    b.use(T.cloth(), '#4a4238');
    b.lathe(
      -17.25,
      1.74,
      7.72,
      [
        [0.16, 0],
        [0.17, 0.008],
        [0.095, 0.02],
        [0.09, 0.1],
        [0.06, 0.12],
        [0, 0.105],
      ],
      14,
    );
    /* trash with paper in it, and paper beside it */
    b.use(T.pnt(), '#5a645e');
    b.cyl(-17.2, 0, 1, 0.13, 0.17, 0.36, 14, { cap: false });
    b.use(T.pnt(), '#efe8d4');
    for (let i = 0; i < 6; i++) b.sphere(-17.2 + r.r(-0.1, 0.1), 0.3 + r.r(0, 0.08), 1 + r.r(-0.1, 0.1), 0.045, 0.04, 0.05, 5, 4);
    b.sphere(-16.92, 0.04, 1.2, 0.045, 0.04, 0.05, 5, 4);
    if (mon) {
      /* the screen is rolled up */
      b.use(T.pnt(), '#4a4a44');
      b.push()
        .t(X0 + 0.12, 2.36, MID)
        .rx(PI / 2);
      b.cyl(0, -1.1, 0, 0.04, 0.04, 2.2, 10);
      b.pop();
    }
  });
  /* curtains: shut on Tuesday, except where the last one never quite meets its neighbour */
  c.area('six', see, (b) => {
    for (const x of [-15.9, -13, -10.1])
      T.at(b, x, 0, Z1 - 0.06, PI, () => N.curtains(b, 0, 0.85, 0.1, 2.5, 1.62, '#5f7258', mon ? 0.13 : x === -10.1 ? 0.468 : 0.52));
  });
  globe(c, see);
  const strip = mon ? undefined : projector(c, see);
  lamps(c, see);
  return { strip };
}
/** the globe: it turns, and it has been improved */
function globe(c: Ctx, see: (p: THREE.Vector3) => boolean) {
  const { w, art } = c,
    ball = new THREE.Group();
  const x = -11.35,
    y = 0.81,
    z = Z0 + 0.22;
  c.area('six', see, (b) => {
    b.cast = false;
    T.at(b, x, y, z, 0.5, () => {
      b.use(T.wd(), '#6a4426');
      b.lathe(
        0,
        0,
        0,
        [
          [0.1, 0],
          [0.105, 0.016],
          [0.03, 0.03],
          [0.018, 0.07],
        ],
        14,
      );
      b.use(T.chr(), '#c9a85a');
      b.push().t(0, 0.25, 0).rz(-0.41);
      const p: number[][] = [];
      for (let i = 0; i <= 12; i++) {
        const a = -PI / 2 + (i / 12) * PI;
        p.push([-Math.cos(a) * 0.182, Math.sin(a) * 0.182, 0]);
      }
      b.tube(p, 0.006, 5);
      b.pop();
    });
  });
  const b = new Builder(),
    u = art.uv('globe');
  b.use(art.paper);
  b.surf(
    26,
    16,
    (a, v) => {
      const p = a * TAU,
        q = (v - 0.5) * PI;
      return [Math.sin(p) * Math.cos(q) * 0.165, Math.sin(q) * 0.165, Math.cos(p) * Math.cos(q) * 0.165];
    },
    { closed: true },
  );
  const g = b.g.u;
  for (let i = 0; i < g.length; i += 2) {
    g[i] = u[0] + (u[2] - u[0]) * g[i];
    g[i + 1] = u[1] + (u[3] - u[1]) * g[i + 1];
  }
  ball.add(b.build());
  ball.traverse((q: any) => (q.matrixAutoUpdate = true));
  const tilt = new THREE.Group();
  tilt.position.set(x, y + 0.25, z);
  tilt.rotation.set(0, 0.5, -0.41, 'YXZ');
  tilt.add(ball);
  w.scene.add(tilt);
  /* the spot with the ballpoint dot looks at whoever comes in. Ink is heavy: that is where it stops, too */
  const home = -(124 / 512) * TAU + 0.6,
    drag = 0.62;
  ball.rotation.y = home;
  let v = 0;
  w.obj.globe = {
    at: tilt.position,
    ball,
    /** give it a push. It always comes to rest with Marrow in front */
    spin(k = 9) {
      const now = ball.rotation.y,
        end = home + Math.ceil((now + k / drag - home) / TAU) * TAU;
      v = (end - now) * drag;
    },
    get turning() {
      return v > 0.12;
    },
  };
  w.ups.push((dt) => {
    if (v < 0.002) return;
    ball.rotation.y += v * dt;
    v -= v * drag * dt;
  });
}
function lamps(c: Ctx, see: (p: THREE.Vector3) => boolean) {
  const { w, mon } = c;
  c.area('six', see, (b) => {
    b.cast = false;
    for (const x of [-15.6, -13.2, -10.8]) for (const z of [2.4, 5.8]) T.at(b, x, H, z, 0, () => T.tubeLamp(b, 1.24, mon ? T.tubeGlow() : null));
  });
  if (mon) for (const x of [-15.4, -11.4]) w.light(x, H - 0.3, 4.1, '#fff0d8', 10, 8, { tag: 'six' });
}
function projector(c: Ctx, see: (p: THREE.Vector3) => boolean): Strip {
  const { w, art } = c,
    W = 2.12,
    Hh = 1.59,
    at = new THREE.Vector3(X0 + 0.15, 1.72, MID),
    lens = new THREE.Vector3(-11.86, 1.1, MID);
  c.area('six', see, (b) => {
    b.cast = false;
    /* roller, cloth, bar, and the string with a ring that somebody has tied a mitten to */
    T.at(b, X0 + 0.14, 0, MID, PI / 2, () => {
      b.use(T.pnt(), '#4a4a44');
      b.push()
        .t(-1.18, 2.66, 0)
        .rz(-PI / 2);
      b.cyl(0, 0, 0, 0.045, 0.045, 2.36, 10);
      b.pop();
      b.use(T.blk(), '#161412');
      b.pic(0, at.y + 0.02, -0.004, W + 0.12, Hh + 0.17);
      b.use(T.pnt(), '#4a4a44');
      b.box(0, at.y - Hh / 2 - 0.09, 0, W + 0.12, 0.03, 0.03);
      b.use(T.cloth(), '#e8e0cc');
      b.bar(0, at.y - Hh / 2 - 0.09, 0.01, 0, 0.7, 0.03, 0.003, 4);
    });
    /* a cart with everything on it */
    T.at(b, -11.55, 0, MID, -PI / 2, () => {
      b.use(T.pnt(), '#8a9288');
      for (const s of [1, -1])
        for (const q of [1, -1]) {
          b.bar(s * 0.25, 0.06, q * 0.19, s * 0.23, 0.94, q * 0.17, 0.012, 6);
          b.sphere(s * 0.25, 0.035, q * 0.19, 0.034, 0.034, 0.02, 8, 6);
        }
      for (const y of [0.22, 0.92]) b.box(0, y, 0, 0.56, 0.02, 0.44, { r: 0.006 });
      b.solid(0, 0, 0, 0.5, 0.94, 0.4, { nocam: true });
      /* the projector */
      b.use(T.pnt(), '#4f5a56');
      b.box(0.02, 0.96, -0.02, 0.15, 0.2, 0.24, { r: 0.02 });
      b.col('#3a4440');
      b.box(0.02, 1.16, -0.05, 0.1, 0.05, 0.14, { r: 0.012 });
      for (let i = 0; i < 5; i++) b.box(0.02, 1.2, -0.1 + i * 0.025, 0.08, 0.02, 0.008);
      b.use(T.chr(), '#b8b4a8');
      b.push()
        .t(0.02, 1.1, 0.1)
        .rx(PI / 2);
      b.cyl(0, 0, 0, 0.03, 0.033, 0.13, 14);
      b.pop();
      b.push()
        .t(0.1, 1.06, 0.02)
        .rz(-PI / 2);
      b.cyl(0, 0, 0, 0.024, 0.024, 0.025, 12);
      b.pop();
      b.use(T.blk(), '#241f1c');
      b.cyl(0.02, 1.02, 0.16, 0.012, 0.012, 0.05, 6);
      /* cassette recorder: five keys, a grille and a pencil for emergencies */
      b.use(T.blk(), '#2a2826');
      b.box(-0.17, 0.94, -0.02, 0.17, 0.06, 0.28, { r: 0.01 });
      b.use(T.chr(), '#a8a498');
      b.box(-0.17, 1.0, -0.08, 0.13, 0.003, 0.09);
      for (let i = 0; i < 5; i++) b.box(-0.23 + i * 0.03, 0.99, -0.145, 0.024, 0.018, 0.024);
      b.use(T.pnt(), '#d8a03a');
      b.bar(-0.1, 0.945, 0.17, -0.24, 0.945, 0.19, 0.004, 5);
      art.lay(b, 'can', -0.02, 0.243, 0.02, 0.16, 0.2);
    });
    T.at(b, -10.95, 0, MID, -PI / 2, () => T.smallChair(b, '#a8784a'));
  });
  // ---- the picture
  const scr = mat(null, { rough: 0.96, env: 0, key: 'school-screen', emissive: '#ffffff', ei: 0.035 }) as THREE.MeshStandardMaterial;
  const cache = new Map<number, THREE.Texture>(),
    black = canvas(8, 6);
  const b = new Builder();
  b.use(scr);
  b.push()
    .t(at.x, at.y, at.z)
    .ry(PI / 2);
  b.pic(0, 0, 0.002, W, Hh);
  b.pop();
  const g = b.build(w.scene),
    mesh = g.children[0] as THREE.Mesh;
  mesh.castShadow = false;
  /* only as much light as fits on the screen: a plate with a hole, that only the lamp can see */
  const plate = new Builder();
  plate.use(mat(null, { key: 'school-gate' }));
  const d = 0.22,
    D = lens.x - at.x,
    k = d / D,
    hw = (W / 2) * k,
    hh = (Hh / 2) * k,
    cy = lens.y + (at.y - lens.y) * k;
  plate
    .push()
    .t(lens.x - d, cy, lens.z)
    .ry(-PI / 2);
  for (const [x, y, a, e] of [
    [0, hh + 0.15, 0.7, 0.3],
    [0, -hh - 0.15, 0.7, 0.3],
    [hw + 0.15, 0, 0.3, 0.7],
    [-hw - 0.15, 0, 0.3, 0.7],
  ])
    plate.box(x, y - e / 2, 0, a, e, 0.002);
  plate.pop();
  const gate = plate.build(w.scene),
    gm = (gate.children[0] as THREE.Mesh).material as THREE.Material;
  gm.colorWrite = false;
  gm.depthWrite = false;
  w.key = { p: lens.clone(), t: at.clone(), c: '#fff4e0', i: 95, ang: 0.3, r: 12 };
  /* the beam and its dust */
  const ray = cone('#fff0d8', 1.15, D, 0.05, 0.03);
  ray.position.copy(lens);
  ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), at.clone().sub(lens).normalize());
  ray.scale.set(0.72, 1, 0.94);
  w.scene.add(ray);
  const dust = motes(90, [D, 0.9, 1.1], { c: '#fff0d0', size: 0.012, vel: [0.01, -0.01, 0.01], swirl: 0.2, op: 0.5 });
  dust.follow(new THREE.Vector3(lens.x - D / 2, 1.42, MID));
  w.scene.add(dust);
  const glowL = w.light(at.x + 0.9, 1.7, MID, '#ffe8c0', 7, 9.5, { tag: 'six', pri: 3 });
  let lit = true;
  const moth = shadowMoth(w, at, W, Hh),
    mean = new THREE.Color();
  const S: Strip = {
    size: [W, Hh],
    at,
    lens,
    mesh,
    get lit() {
      return lit;
    },
    frame(f) {
      let t: THREE.Texture, cv: HTMLCanvasElement | undefined;
      if (typeof f === 'number') {
        const n = ((f % FRAMES.length) + FRAMES.length) % FRAMES.length;
        if (!cache.has(n)) {
          const [cc, gg] = canvas(512, 384);
          FRAMES[n](gg, 512, 384);
          const q = canvasTex(cc);
          w.disposables.push(q);
          cache.set(n, q);
        }
        t = cache.get(n)!;
      } else if ((f as THREE.Texture).isTexture) t = f as THREE.Texture;
      else {
        t = canvasTex(f as HTMLCanvasElement);
        w.disposables.push(t);
      }
      cv = t.image as HTMLCanvasElement;
      scr.map = t;
      scr.emissiveMap = t;
      scr.needsUpdate = true;
      /* the room takes the colour of the picture */
      try {
        black[1].drawImage(cv, 0, 0, 8, 6);
        const p = black[1].getImageData(0, 0, 8, 6).data;
        let R = 0,
          G = 0,
          B = 0;
        for (let i = 0; i < p.length; i += 4) {
          R += p[i];
          G += p[i + 1];
          B += p[i + 2];
        }
        mean.setRGB(R / 12240, G / 12240, B / 12240, THREE.SRGBColorSpace);
        const l = Math.max(mean.r, mean.g, mean.b, 0.05);
        glowL.i = 3 + 11 * l;
        glowL.c.copy(mean.multiplyScalar(1 / l)).lerp(new THREE.Color('#ffe8c8'), 0.35);
      } catch {
        /* a picture that cannot be read lights the room as the last one did */
      }
    },
    on(yes) {
      lit = yes;
      glowL.on = yes;
      ray.visible = dust.visible = yes;
      scr.emissiveIntensity = yes ? 0.035 : 0;
      if (E.pool) E.pool.key.intensity = yes ? 95 : 0;
      if (w.key) w.key.i = yes ? 95 : 0;
    },
    moth,
    inBeam: (x, y, q = 0.45) => new THREE.Vector3(lens.x - q, lens.y + ((at.y - lens.y) * q) / D + (y * Hh * q) / 2 / D, MID + (x * W * q) / 2 / D),
  };
  S.frame(0);
  w.ups.push(() => {
    const on = lit && see(E.cam.position);
    ray.visible = dust.visible = mesh.visible = on;
    moth.g.visible = on && moth.state !== 'off';
  });
  return S;
}
/** what two hands make in front of a lamp. When the hands are gone it goes on for a moment by itself */
function shadowMoth(w: World, at: THREE.Vector3, W: number, Hh: number) {
  const g = new THREE.Group(),
    m = new THREE.MeshBasicMaterial({ color: '#0b0806', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
    sh = new THREE.Shape();
  /* four fingers, and a thumb for the body */
  sh.moveTo(0, -0.17);
  sh.quadraticCurveTo(0.07, -0.2, 0.13, -0.15);
  for (const [x, y, q, r] of [
    [0.33, -0.17, 0.2, -0.075],
    [0.42, -0.03, 0.23, 0.0],
    [0.44, 0.12, 0.22, 0.075],
    [0.37, 0.25, 0.13, 0.12],
  ]) {
    sh.quadraticCurveTo(x * 0.8, y - 0.045, x, y);
    sh.quadraticCurveTo(x + 0.012, y + 0.045, x - 0.045, y + 0.05);
    sh.quadraticCurveTo((x + q) / 2, y + 0.05, q, r);
  }
  sh.quadraticCurveTo(0.05, 0.16, 0.025, 0.27);
  sh.quadraticCurveTo(0, 0.2, 0, -0.17);
  const ge = new THREE.ShapeGeometry(sh, 7),
    wings = [1, -1].map((s) => {
      const q = new THREE.Mesh(ge, m);
      q.scale.x = s;
      q.renderOrder = 4;
      g.add(q);
      return q;
    });
  g.position.set(at.x + 0.008, at.y, at.z);
  g.rotation.y = PI / 2;
  g.visible = false;
  w.scene.add(g);
  w.disposables.push(m, ge);
  let state: 'off' | 'hands' | 'alone' = 'off',
    t = 0,
    ph = 0;
  w.ups.push((dt) => {
    if (state === 'off') return;
    t += dt;
    const alone = state === 'alone';
    /* hands flap like hands; what is left flaps like a moth */
    ph += dt * (alone && t > 0.9 ? 17 : 7);
    const k = 0.62 + 0.38 * Math.sin(ph),
      rise = alone ? clamp((t - 1.1) / 1.5) : 0;
    wings.forEach((q, i) => (q.scale.x = (i ? -1 : 1) * k));
    g.position.set(
      at.x + 0.008,
      at.y - 0.08 + 0.03 * Math.sin(t * 2.1) + rise * rise * (Hh * 0.62),
      at.z + 0.05 * Math.sin(t * 1.3) - rise * W * 0.42,
    );
    g.rotation.z = (alone ? 0.1 + rise * 0.5 : 0.08) * Math.sin(t * (alone ? 3 : 1.7)) + rise * 0.5;
    const edge = clamp((at.y + Hh / 2 - g.position.y) / 0.2) * clamp((W / 2 - Math.abs(g.position.z - at.z)) / 0.2);
    m.opacity = damp(m.opacity, 0.84 * edge, 9, dt);
    if (alone && rise >= 1 && m.opacity < 0.02) state = 'off';
  });
  return {
    g,
    get state() {
      return state;
    },
    /** 'hands': there it is; 'alone': the hands are down, it is not; 'off' */
    set(s: typeof state) {
      if (s === 'hands' && state === 'off') m.opacity = 0;
      state = s;
      t = 0;
    },
  };
}
