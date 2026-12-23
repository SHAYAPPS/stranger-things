// Smelt Run as a thing in the room: a real table with a real ball on it, that you can lean on. The rules are in smelt.ts, the paint in smeltart.ts.
import * as THREE from 'three';
import type { World } from '../../../core/world';
import type { Dir } from '../../../story/director';
import { Mini } from '../../../story/mini';
import { Builder } from '../../../gfx/builder';
import { glow, mat } from '../../../gfx/materials';
import { canvasTex } from '../../../gfx/textures';
import { F, fit } from '../../../kit/signs';
import { E } from '../../../core/engine';
import { A } from '../../../core/audio';
import { canvas, clamp, damp, PI, V } from '../../../core/util';
import { flag, setFlag } from '../../../play/state';
import { M, part, quick, snd, tick, type G } from '../common-b';
import type { Shop } from '../shell';
import { arch, BUCKET, EDGE, FLIPPER, GUIDES, LANE, LANES, LANTERNS, RAILS, RIGHT, SLINGS, Table, TARGETS } from './smelt';
import { PILOTS, smeltSheet } from './smeltart';
/** digits on drums, and a few other numbers that change: one small picture for all of them */
export class Reels {
  readonly m: THREE.Material;
  private t: THREE.CanvasTexture;
  private g: G;
  constructor(w: World) {
    const [c, g] = canvas(256, 128);
    this.g = g;
    g.fillStyle = '#0a0a0c';
    g.fillRect(0, 0, 256, 128);
    this.t = canvasTex(c) as THREE.CanvasTexture;
    this.m = glow('#ffffff', 0.92, { map: this.t });
    w.disposables.push(this.t);
  }
  /** part 0 is the upper half, 1 the lower one: where it is in the picture */
  uv(i: 0 | 1): [number, number, number, number] {
    return [0, i ? 0 : 0.5, 1, i ? 0.5 : 1];
  }
  /** `v` may be between two numbers: then the last drum is on its way */
  show(i: 0 | 1, v: number, n: number, bg = '#f4ead0', fg = '#1a1614') {
    const g = this.g,
      y = i * 64,
      w = 256 / n;
    g.save();
    g.beginPath();
    g.rect(0, y, 256, 64);
    g.clip();
    let up = v;
    for (let k = n - 1; k >= 0; k--) {
      const d = ((up % 10) + 10) % 10,
        lo = Math.floor(d + 1e-6),
        /* a drum only turns while the one to its right goes from nine to nought */
        f = k === n - 1 ? d - lo : 0,
        x = k * w;
      g.fillStyle = bg;
      g.fillRect(x + 2, y, w - 4, 64);
      g.fillStyle = fg;
      fit(g, String(lo), x + w / 2, y + 35 - f * 64, w * 0.84, 56, F.ov, 800);
      if (f > 0.01) fit(g, String((lo + 1) % 10), x + w / 2, y + 35 + (1 - f) * 64, w * 0.84, 56, F.ov, 800);
      const q = g.createLinearGradient(0, y, 0, y + 64);
      q.addColorStop(0, 'rgba(0,0,0,.55)');
      q.addColorStop(0.3, 'rgba(0,0,0,0)');
      q.addColorStop(0.7, 'rgba(0,0,0,0)');
      q.addColorStop(1, 'rgba(0,0,0,.55)');
      g.fillStyle = q;
      g.fillRect(x + 2, y, w - 4, 64);
      up = Math.floor(up / 10 + 1e-6);
    }
    g.restore();
    this.t.needsUpdate = true;
  }
}
/** small lamps: all in one piece, each with its own color */
class Lamps {
  mesh!: THREE.Mesh;
  private at: Record<string, [number, number, THREE.Color]> = {};
  private is: Record<string, number> = {};
  private b = new Builder(null);
  constructor() {
    this.b.cast = false;
    this.b.recv = false;
    this.b.use(glow('#ffffff', 1.7, { vc: true }));
  }
  add(n: string, col: string, f: (b: Builder) => void) {
    const g = this.b.g,
      a = g.p.length / 3;
    this.b.col('#ffffff');
    f(this.b);
    this.at[n] = [a, g.p.length / 3, new THREE.Color(col)];
    this.is[n] = -1;
  }
  done(to: THREE.Object3D) {
    const g = this.b.build(to) as THREE.Object3D;
    this.mesh = g.children[0] as THREE.Mesh;
    for (const n in this.at) this.set(n, 0);
  }
  /** 0 out, 1 on */
  set(n: string, k: number) {
    k = Math.round(clamp(k) * 12) / 12;
    if (this.is[n] === k) return;
    this.is[n] = k;
    const [a, z, c] = this.at[n],
      at = this.mesh.geometry.attributes.color as THREE.BufferAttribute,
      v = 0.09 + 0.91 * k;
    for (let i = a; i < z; i++) at.setXYZ(i, c.r * v, c.g * v, c.b * v);
    at.needsUpdate = true;
  }
  names() {
    return Object.keys(this.at);
  }
}
const SLOPE = 0.113,
  FY = 0.885,
  FZ = 0.5,
  BEST0 = 19640;
/** the best there has been on it, the player's or Hilda's */
export const best = () => Math.max(BEST0, (flag('arcade.smelt') as number) || 0);
export interface Pinball {
  p: THREE.Vector3;
  play(s: Dir): Promise<number>;
}
/** `b` stands on the floor in the middle of the table; +z is where the player stands. `G0` is a group in the same place. Whatever glows goes into `glows`: a light has to look after it */
export function pinball(w: World, S: Shop, b: Builder, G0: THREE.Object3D, reels: Reels, glows: THREE.Object3D[]): Pinball {
  const P = smeltSheet(),
    p0 = b.world(0, 1, 0);
  P.wake(w, p0, 24);
  b.solid(0, 0, -0.02, 0.64, 1.75, 1.22);
  /* ---- the box on its legs */
  const cut: number[][] = [
    [-0.62, 0.6],
    [0.57, 0.52],
    [0.57, 0.94],
    [-0.62, 1.075],
  ];
  for (const s of [1, -1]) {
    b.use(M.dark(), '#6a2018');
    b.push().ry(-PI / 2);
    b.prism(cut as any, s > 0 ? -0.3 : 0.276, s > 0 ? -0.276 : 0.3);
    b.pop();
    /* the paint: front on the right hand for one side, on the left for the other */
    const [u0, v0, u1, v1] = P.uv('cab'),
      q = cut.map(([z, y]) => {
        const k = (z + 0.62) / 1.19;
        return [s * 0.3012, y, z, u0 + (u1 - u0) * (s > 0 ? 1 - k : k), v0 + (v1 - v0) * clamp((y - 0.52) / 0.555)];
      });
    b.use(P.m);
    const o = s > 0 ? [1, 0, 3, 2] : [0, 1, 2, 3];
    b.quad(
      q[o[0]].slice(0, 3) as any,
      q[o[1]].slice(0, 3) as any,
      q[o[2]].slice(0, 3) as any,
      q[o[3]].slice(0, 3) as any,
      o.flatMap((i) => [q[i][3], q[i][4]]) as any,
    );
    b.use(M.chrome(), '#d4d4d0');
    b.bar(s * 0.288, 0.948, 0.57, s * 0.288, 1.083, -0.62, 0.0155, 6);
    b.use(M.shiny(), '#c8301e');
    b.push()
      .t(s * 0.301, 0.87, 0.47)
      .rz((-s * PI) / 2);
    b.cyl(0, 0, 0, 0.014, 0.012, 0.014, 12);
    b.pop();
    for (const z of [0.52, -0.56]) {
      b.use(M.chrome(), '#a8a8a2');
      b.push().t(s * 0.275, 0, z);
      b.prism(
        [
          [-0.012, 0.02],
          [0.012, 0.02],
          [0.03, 0.62],
          [-0.03, 0.62],
        ],
        -0.004,
        0.004,
      );
      b.push().ry(PI / 2);
      b.prism(
        [
          [-0.012, 0.02],
          [0.012, 0.02],
          [0.03, 0.62],
          [-0.03, 0.62],
        ],
        -0.004,
        0.004,
      );
      b.pop();
      b.cyl(0, 0, 0, 0.022, 0.014, 0.03, 10);
      b.pop();
    }
  }
  b.use(M.dark(), '#8a2a20');
  b.box(0, 0.52, 0.556, 0.56, 0.415, 0.024);
  b.box(0, 0.6, -0.608, 0.56, 0.46, 0.024);
  b.box(0, 0.53, 0, 0.556, 0.012, 1.14);
  b.use(M.chrome(), '#dcdcd8');
  b.box(0, 0.918, 0.578, 0.624, 0.034, 0.066, { r: 0.012 });
  b.use(M.dark(), '#2e2f33');
  b.box(-0.02, 0.58, 0.567, 0.27, 0.24, 0.012, { r: 0.004 });
  b.use(M.chrome(), '#c0c0ba');
  b.box(-0.07, 0.72, 0.577, 0.03, 0.05, 0.01, { r: 0.003 });
  b.box(-0.02, 0.62, 0.577, 0.09, 0.05, 0.006, { r: 0.003 });
  P.pic(b, 'legion', 0.17, 0.72, 0.5735, 0.16);
  /* ---- the head */
  b.push().t(0, 1.05, -0.6);
  b.use(M.dark(), '#6a2018');
  b.box(0, 0, -0.02, 0.34, 0.1, 0.16);
  b.box(0, 0.08, -0.05, 0.68, 0.64, 0.18);
  b.use(M.chrome(), '#d4d4d0');
  for (const s of [1, -1]) b.box(s * 0.33, 0.08, 0.044, 0.02, 0.64, 0.012);
  b.box(0, 0.7, 0.044, 0.68, 0.02, 0.012);
  b.box(0, 0.08, 0.044, 0.68, 0.02, 0.012);
  P.pic(b, 'best', -0.235, 0.775, 0.02, 0.16);
  b.pop();
  /* ---- the field, seen by somebody the ball's size */
  b.push().t(0, FY, FZ).rx(SLOPE);
  const f = (x: number, y: number, h = 0): number[] => [x, h, -y];
  {
    const [u0, v0, u1, v1] = P.uv('field');
    b.use(P.m);
    b.quad(f(-0.262, -0.023) as any, f(0.262, -0.023) as any, f(0.262, 1.07) as any, f(-0.262, 1.07) as any, [u1, v0, u1, v1, u0, v1, u0, v0] as any);
  }
  const wall = (p: number[][], h: number, t: number) => {
    for (let i = 1; i < p.length; i++) {
      const [x0, y0] = p[i - 1],
        [x1, y1] = p[i],
        l = Math.hypot(x1 - x0, y1 - y0);
      b.push()
        .t((x0 + x1) / 2, 0, -(y0 + y1) / 2)
        .ry(Math.atan2(y1 - y0, x1 - x0));
      b.box(0, 0, 0, l + t * 0.6, h, t);
      b.pop();
    }
  };
  b.use(M.wood(), '#8a5a34');
  for (const s of [1, -1]) b.box(s * 0.266, 0, -0.53, 0.02, 0.036, 1.1);
  b.box((RIGHT + LANE) / 2, 0, -0.4, 0.0062, 0.026, 0.8);
  /* the corners behind the arch */
  const A0 = arch(18);
  b.use(M.dark(), '#1f4a5a');
  for (const s of [1, -1]) {
    const c = b.v(s * 0.262, 0.031, -1.075, 0, 1, 0, 0, 0),
      ids: number[] = [];
    for (let i = 0; i <= 9; i++) {
      const q = A0[s < 0 ? i : 18 - i];
      ids.push(b.v(q[0], 0.031, -q[1], 0, 1, 0, 0, 0));
    }
    for (let i = 0; i < 9; i++) s > 0 ? b.tri(c, ids[i + 1], ids[i]) : b.tri(c, ids[i], ids[i + 1]);
  }
  b.use(M.chrome(), '#c8ccca');
  b.surf(18, 1, (u, v) => {
    const q = A0[Math.round(u * 18)];
    return [q[0], v * 0.033, -q[1]];
  });
  for (const g of GUIDES) wall(g, 0.018, 0.0045);
  for (const x of RAILS)
    b.tube(
      [
        [x, 0, -0.888],
        [x, 0.02, -0.892],
        [x, 0.02, -0.918],
        [x, 0, -0.922],
      ],
      0.0022,
      5,
    );
  b.bar(LANE - 0.004, 0.024, -0.81, EDGE, 0.024, -0.852, 0.0016, 4);
  /* rubber, posts, the two triangles */
  for (const [i, s] of SLINGS.entries()) {
    b.use(M.dark(), '#b8362a');
    b.push().rx(-PI / 2);
    const t = i ? [s[2], s[1], s[0]] : [s[0], s[1], s[2]];
    b.prism(t as any, 0.024, 0.028);
    b.pop();
    b.use(M.matte(), '#e8e0d0');
    wall([...s, s[0]], 0.007, 0.004);
    b.use(M.chrome(), '#d8d8d4');
    for (const [x, y] of s) b.cyl(x, 0, -y, 0.004, 0.004, 0.032, 7);
  }
  b.use(M.dark(), '#d8a43a');
  for (const [i, t] of TARGETS.entries()) {
    const x = t.a[0] + (i < 3 ? -0.003 : 0.003),
      y = (t.a[1] + t.b[1]) / 2;
    b.use(M.dark(), '#d8a43a');
    b.box(x, 0, -y, 0.005, 0.026, 0.029);
    b.push()
      .t(x + (i < 3 ? 0.0028 : -0.0028), 0.0132, -y)
      .ry(i < 3 ? PI / 2 : -PI / 2);
    P.pic(b, 't' + i, 0, 0, 0, 0.027, 0.0245);
    b.pop();
  }
  for (const [x, y] of LANTERNS) {
    b.use(M.dark(), '#f2ead6');
    b.cyl(x, 0, -y, 0.031, 0.031, 0.008, 18);
    b.cyl(x, 0.008, -y, 0.023, 0.023, 0.03, 14);
  }
  /* a pail on its side */
  b.push().t(BUCKET[0] - 0.004, 0, -BUCKET[1]);
  b.use(M.matte(), '#030405');
  b.cyl(0, 0.0012, 0, 0.0165, 0.0165, 0, 16);
  b.use(M.chrome(), '#b0b6b8');
  b.tube(
    Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * PI * 2) * 0.0178, 0.003, Math.sin((i / 12) * PI * 2) * 0.0178]),
    0.0022,
    5,
    false,
  );
  b.push()
    .t(-0.026, 0.02, 0)
    .rz(PI / 2 - 0.2);
  b.cyl(0, 0, 0, 0.012, 0.018, 0.028, 12, { cap: false });
  b.pop();
  b.pop();
  /* the apron over the drain, and the card on it */
  b.use(M.dark(), '#8a2a20');
  b.push().rx(-PI / 2);
  b.prism(
    [
      [-0.256, -0.02],
      [RIGHT, -0.02],
      [RIGHT, 0.1],
      [0.075, 0.03],
      [-0.125, 0.03],
      [-0.256, 0.1],
    ],
    0.026,
    0.031,
  );
  b.pop();
  P.pic(
    (b
      .push()
      .t(-0.026, 0.0318, -0.004)
      .rx(-PI / 2),
    b),
    'card',
    0,
    0,
    0,
    0.1,
  );
  b.pop();
  b.pop();
  /* ---- what moves */
  const G = new THREE.Group();
  G.position.set(0, FY, FZ);
  G.rotation.x = SLOPE;
  G0.add(G);
  const fl = [0, 1].map((i) => {
    const F2 = FLIPPER,
      q = i ? F2.r : F2.l,
      g = part(G, q[0], 0.004, -q[1], (c) => {
        c.use(M.shiny(), '#c8301e');
        const n = 8,
          o: number[][] = [];
        for (let a = 0; a <= n; a++) {
          const t = PI / 2 + (a / n) * PI;
          o.push([Math.cos(t) * F2.w0, Math.sin(t) * F2.w0]);
        }
        for (let a = 0; a <= n; a++) {
          const t = -PI / 2 + (a / n) * PI;
          o.push([F2.len + Math.cos(t) * F2.w1, Math.sin(t) * F2.w1]);
        }
        c.push().rx(-PI / 2);
        c.prism(o as any, 0, 0.019);
        c.pop();
        c.use(M.chrome(), '#e0e0dc');
        c.cyl(0, 0.019, 0, 0.005, 0.004, 0.004, 8);
      });
    return g;
  });
  const ball = part(G, 0, 0, 0, (c) => {
    c.use(M.chrome(), '#f4f4f2');
    c.sphere(0, 0, 0, 0.0135, 0.0135, 0.0135, 14, 9);
  });
  const rod = part(G, (LANE + EDGE) / 2, 0.012, -0.05, (c) => {
    c.use(M.chrome(), '#d8d8d4');
    c.bar(0, 0, 0.004, 0, 0, 0.15, 0.004, 7);
    c.push()
      .t(0, 0, 0.15)
      .rx(PI / 2);
    c.lathe(
      0,
      0,
      0,
      [
        [0.0, -0.004],
        [0.013, 0],
        [0.017, 0.008],
        [0.012, 0.018],
        [0, 0.02],
      ],
      12,
    );
    c.pop();
  });
  for (const o of [...fl, ball, rod]) o.traverse((c) => ((c.matrixAutoUpdate = true), (c.castShadow = false)));
  /* ---- what glows */
  const L = new Lamps(),
    dot = (x: number, y: number, r: number) => (c: Builder) => {
      c.push().t(0, FY, FZ).rx(SLOPE);
      c.cyl(x, 0.0014, -y, r, r, 0, 12);
      c.pop();
    };
  TARGETS.forEach((t, i) => L.add('t' + i, '#ffb040', dot((t.a[0] + t.b[0]) / 2 + (i < 3 ? 0.0387 : -0.0387), (t.a[1] + t.b[1]) / 2, 0.0115)));
  LANES.forEach((p, i) => L.add('n' + i, '#58e0e8', dot(p[0], p[1] - 0.0524, 0.0108)));
  LANTERNS.forEach((p, i) =>
    L.add('l' + i, '#ffc860', (c) => {
      c.push().t(0, FY, FZ).rx(SLOPE).t(p[0], 0.038, -p[1]);
      c.lathe(
        0,
        0,
        0,
        [
          [0.034, 0],
          [0.036, 0.004],
          [0.03, 0.012],
          [0.014, 0.018],
          [0.0, 0.019],
        ],
        14,
      );
      c.pop();
    }),
  );
  for (let i = 0; i < 9; i++)
    L.add('s' + i, '#bff4ff', (c) => {
      const y = 0.24 + i * 0.038,
        x = -0.025 + Math.sin(i * 0.9) * 0.02;
      /* not on top of the writing */
      if (Math.abs(y - 0.43) < 0.034) return;
      c.push()
        .t(0, FY, FZ)
        .rx(SLOPE)
        .t(x, 0.0016, -y)
        .ry(Math.cos(i * 0.9) * -0.4);
      c.tri(c.v(0, 0, -0.012, 0, 1, 0, 0, 0), c.v(-0.0045, 0, 0.004, 0, 1, 0, 0, 0), c.v(0.0045, 0, 0.004, 0, 1, 0, 0, 0));
      c.tri(c.v(0, 0, 0.002, 0, 1, 0, 0, 0), c.v(-0.005, 0, 0.011, 0, 1, 0, 0, 0), c.v(0.005, 0, 0.011, 0, 1, 0, 0, 0));
      c.pop();
    });
  const pilot = ['b1', 'b2', 'b3', 'again', 'tilt', 'over'];
  /* a line under the numbers, a bead beside the words */
  pilot.forEach((n, i) =>
    L.add(n, i === 4 ? '#ff4a2a' : '#ffe08a', (c) =>
      c.box((PILOTS[i] - 0.5) * 0.64, i < 3 ? 1.1475 : 1.156, -0.5495, i < 3 ? 0.022 : 0.01, i < 3 ? 0.004 : 0.01, 0.002),
    ),
  );
  L.done(G0);
  /* the glass with the river on it, lit from behind, and the drums in its window */
  const head = new Builder(null);
  head.cast = false;
  head.use(glow('#ffffff', 0.95, { map: P.tex }));
  {
    const [a, c, d, e] = P.uv('glass');
    head.pic(0, 1.445, -0.551, 0.64, 0.6, a, c, d, e);
  }
  head.use(reels.m);
  head.pic(0, 1.445 + 0.6 * (0.5 - 0.08), -0.549, 0.64 * 0.39, 0.6 * 0.088, ...reels.uv(0));
  glows.push(...(head.build(G0) as THREE.Object3D).children, L.mesh);
  reels.show(0, 7010, 5);
  /* ---- waiting for somebody: a lantern now and then */
  let busy = false,
    t0 = 0;
  tick(w, S, (dt) => {
    if (busy || !S.lit) return;
    t0 += dt;
    const n = Math.floor(t0 * 2.2) % 8;
    for (let i = 0; i < 3; i++) L.set('l' + i, n === i || n === 6 ? 1 : 0.1);
    for (let i = 0; i < 5; i++) L.set('t' + i, n >= i && n < 6 ? 0.9 : 0);
    for (let i = 0; i < 9; i++) L.set('s' + i, (Math.floor(t0 * 6) + 9 - i) % 9 < 2 ? 0.7 : 0);
    L.set('over', Math.floor(t0 * 1.1) % 2);
  });
  const rest = () => {
    fl.forEach((g, i) => (g.rotation.y = i ? PI - FLIPPER.rest : FLIPPER.rest));
    ball.position.set((LANE + EDGE) / 2, 0.0135, -0.07);
    rod.position.z = -0.05;
  };
  rest();
  const world = (x: number, y: number, z: number) => G0.localToWorld(V(x, y, z));
  return {
    p: p0,
    async play(s) {
      if (quick(s)) {
        await s.wait(0.05);
        return 0;
      }
      let n = 0;
      busy = true;
      E.player.a!.root.visible = false;
      try {
        await s.cut(
          async () => {
            /* down over the flippers while it rolls, up to the drums while it does not */
            const tall = innerHeight > innerWidth,
              g = new Smelt({ ball, fl, rod, L, reels });
            const o = world(0, 0, 0),
              by = (y: number, z: number) => world(0, y, z).sub(o).multiplyScalar(g.low);
            s.shot({
              from: world(0, 1.7, 1.05),
              look: world(0, 1.3, -0.4),
              ride: () => by(-0.08, tall ? -0.14 : -0.25),
              track: () => by(-0.31, 0.4),
              fov: tall ? 72 : 46,
              dur: 1e5,
              dof: 0,
              hand: 0.12,
            });
            n = await s.mini(g);
          },
          { skip: false, bars: false },
        );
      } finally {
        E.player.a!.root.visible = true;
        busy = false;
        rest();
        for (const k of L.names()) L.set(k, 0);
      }
      return n;
    },
  };
}
interface Parts {
  ball: THREE.Object3D;
  fl: THREE.Object3D[];
  rod: THREE.Object3D;
  L: Lamps;
  reels: Reels;
}
class Smelt extends Mini<number> {
  help: [string, string][] = [
    ['A D', 'Flippers'],
    ['W', 'Nudge'],
    ['use', 'Hold to shoot'],
    ['alt', 'Walk away'],
  ];
  private T: Table;
  private shown = 0;
  private roll = 0;
  private clickT = 0;
  private flash: Record<string, number> = {};
  private word = '';
  private wordT = 0;
  private top = 0;
  private over = 0;
  private first = best();
  private fingers = new Map<number, { side: number; y: number; t: number }>();
  private pull = false;
  /** how far the head is bent over the table, 0 to 1 */
  low = 0;
  constructor(private q: Parts) {
    super(960, 540);
    this.T = this.fresh();
    if (E.input.dev === 'touch')
      this.help = [
        ['Left half', 'Left flipper'],
        ['Right half', 'Right flipper'],
        ['Swipe up', 'Nudge'],
        ['Hold', 'Shoot'],
      ];
    const c = this.cv,
      side = (e: PointerEvent) => {
        const r = c.getBoundingClientRect();
        return e.clientX < r.left + r.width / 2 ? 0 : 1;
      };
    if (E.input.dev === 'touch') Object.assign(c.style, { width: '100vw', height: '78vh' });
    c.onpointerdown = (e) => {
      this.fingers.set(e.pointerId, { side: side(e), y: e.clientY, t: this.t });
      if (e.pointerType !== 'mouse') E.input.dev = 'touch';
      this.click = true;
      c.setPointerCapture(e.pointerId);
      A.unlock();
    };
    c.onpointermove = (e) => {
      const f = this.fingers.get(e.pointerId);
      if (!f || f.y - e.clientY < 46) return;
      f.y = -1e6;
      if (this.t - f.t < 0.5) this.T.nudge(0);
    };
    c.onpointerup = c.onpointercancel = (e) => this.fingers.delete(e.pointerId);
  }
  private fresh() {
    this.top = 0;
    return new Table((e, i) => this.ev(e, i));
  }
  private say(t: string, d = 1.8) {
    this.word = t;
    this.wordT = d;
  }
  private ev(e: string, i: number) {
    const at = this.q.ball.getWorldPosition(V());
    if (e === 'lantern') {
      this.flash['l' + i] = 0.16;
      snd('bumper', at, 0.8, 1 + i * 0.12);
      E.shake = Math.max(E.shake, 0.05);
    } else if (e === 'sling') snd('bumper', at, 0.55, 1.5);
    else if (e === 'target') snd('plink', at, 0.9, 1 + i * 0.12);
    else if (e === 'lane') snd('ding', at, 0.5, 1.2 + i * 0.15);
    else if (e === 'flip') snd('flip', at, 0.8, 1 + i * 0.05);
    else if (e === 'wall') A.sfx('click', { p: at, v: Math.min(0.22, i * 0.07), r: 0.7 });
    else if (e === 'plunge') snd('flip', at, 0.7, 0.7);
    else if (e === 'bucket') {
      A.sfx('splash', { p: at, v: 0.5, r: 1.6 });
      this.say('In the bucket');
    } else if (e === 'kick') snd('flip', at, 0.8, 0.8);
    else if (e === 'drain') {
      A.sfx('splash', { p: at, v: 0.6, r: 0.8 });
      if (!this.T.tilted) this.say('The lake keeps it');
    } else if (e === 'nudge') {
      E.shake = 0.32;
      A.sfx('thud', { v: 0.5, r: 1.2 });
      if (this.T.shake > 0.75) this.say('Easy', 0.8);
    } else if (e === 'tilt') {
      snd('tilt', at);
      this.say('Tilt');
    } else if (e === 'smelt') {
      this.say('The smelt are running', 2.6);
      for (let k = 0; k < 8; k++) snd('ding', at, 0.5, [1, 1.25, 1.5, 2][k % 4] * 0.9);
    } else if (e === 'net') this.say('The lanterns are lit');
    else if (e === 'replay') {
      snd('bumper', at, 1, 0.5);
      this.say('Another ball for nothing', 2.4);
    } else if (e === 'again') this.say('Shoot again');
    else if (e === 'over') {
      this.over = 0.01;
      this.top = Math.max(this.top, i);
      if (i > ((flag('arcade.smelt') as number) || 0)) setFlag('arcade.smelt', i);
      A.sfx('switch', { v: 0.5 });
    }
  }
  step(dt: number) {
    const T = this.T,
      i = E.input,
      q = this.q,
      L = q.L;
    if (this.bot || this.t > 1500) return this.win(T.lb, 0);
    if (i.hit.has('alt') && !this.ended) return this.win(Math.max(this.top, T.lb), 0);
    this.wordT -= dt;
    const F2 = [...this.fingers.values()],
      left = i.down.has('left') || i.mx < -0.5 || F2.some((f) => !f.side),
      right = i.down.has('right') || i.mx > 0.5 || F2.some((f) => f.side);
    if (T.st === 'over') {
      this.over += dt;
      if (this.over > 1.2 && T.due <= 0 && (i.hit.has('use') || this.click)) {
        A.sfx('coin', { v: 0.6 });
        this.T = this.fresh();
        this.shown = this.roll = 0;
        q.reels.show(0, 0, 5);
        this.over = 0;
      }
    } else {
      const lane = T.st === 'lane' && T.vy === 0 && T.y < 0.08,
        hold = i.down.has('use') || i.down.has('down') || F2.length > 0;
      if (lane && hold && this.t > 0.35) {
        T.pull = Math.min(1, T.pull + dt * 1.15);
        this.pull = true;
      } else if (this.pull) {
        T.launch();
        this.pull = false;
      }
      T.want = lane && hold ? [false, false] : [left, right];
      if (i.hit.has('up')) T.nudge(left === right ? 0 : left ? 1 : -1);
      if (i.hit.has('use') && !lane && T.st === 'play') T.nudge(0);
    }
    T.step(Math.min(dt, 0.05));
    this.low = damp(
      this.low,
      T.st === 'play' || T.st === 'bucket' || (T.st === 'lane' && T.vy > 0) ? 1 : T.st === 'lane' ? 0.75 : 0,
      T.st === 'over' ? 1.6 : 3.2,
      dt,
    );
    /* the drums click round, one pound of chimes after the other */
    if (T.due > 0 && (this.clickT -= dt) <= 0) {
      const n = T.due >= 1000 ? 1000 : T.due >= 100 ? 100 : 10;
      T.due -= n;
      this.shown += n;
      this.clickT = 0.075;
      snd('ding', undefined, 0.24, n === 1000 ? 0.62 : n === 100 ? 0.83 : 1.1);
    }
    if (Math.abs(this.roll - this.shown) > 0.5) {
      this.roll = damp(this.roll, this.shown, 26, dt);
      if (Math.abs(this.roll - this.shown) < 0.6) this.roll = this.shown;
      q.reels.show(0, Math.round(this.roll) % 100000, 5);
    }
    /* put everything where it is */
    q.fl.forEach((g, k) => {
      const a = FLIPPER.rest + (FLIPPER.up - FLIPPER.rest) * T.k[k];
      g.rotation.y = k ? PI - a : a;
    });
    q.ball.visible = T.st !== 'gone';
    q.ball.position.set(T.x, T.st === 'bucket' ? 0.004 : 0.0135, -T.y);
    q.ball.rotation.x += dt * T.vy * -60;
    q.rod.position.z = -0.05 + T.pull * 0.05;
    for (const k in this.flash) this.flash[k] = Math.max(0, this.flash[k] - dt);
    const run = T.run > 0,
      on = Math.floor(this.t * 7);
    for (let k = 0; k < 5; k++) L.set('t' + k, run ? +(on % 5 === k) : T.letters[k] ? 1 : 0.06);
    for (let k = 0; k < 3; k++) {
      L.set('n' + k, T.net[k] ? 1 : 0.06);
      L.set('l' + k, this.flash['l' + k] > 0 ? 1 : T.lit ? 0.7 : 0.18);
    }
    for (let k = 0; k < 9; k++) L.set('s' + k, run ? +((Math.floor(this.t * 12) + 9 - k) % 9 < 3) : 0);
    for (let k = 1; k < 4; k++) L.set('b' + k, +(T.ball === k && T.st !== 'over'));
    L.set('again', +T.again);
    L.set('tilt', +T.tilted);
    L.set('over', +(T.st === 'over'));
  }
  draw(g: G) {
    const T = this.T,
      line = (t: string, x: number, y: number, px: number, al: CanvasTextAlign, a = 1, c = '#fff2d2', f = F.ov, wt = 700) => {
        g.globalAlpha = a;
        g.font = `${wt} ${px}px ${f}`;
        g.textAlign = al;
        g.textBaseline = 'middle';
        g.lineWidth = px * 0.22;
        g.strokeStyle = 'rgba(10,8,14,.75)';
        g.lineJoin = 'round';
        g.strokeText(t, x, y);
        g.fillStyle = c;
        g.fillText(t, x, y);
        g.globalAlpha = 1;
      };
    line(this.shown.toLocaleString('en-US') + ' lb', 34, 210, 34, 'left', 1, '#ffe08a', F.cap, 400);
    line(T.st === 'over' ? 'Game over' : `Ball ${T.ball} of 3`, 34, 248, 18, 'left', 0.95);
    line(`Most ever: ${Math.max(this.first, this.top).toLocaleString('en-US')} lb`, 34, 274, 15, 'left', 0.75);
    line(this.first > BEST0 || this.top > BEST0 ? 'You' : 'Hilda K., 1971', 34, 294, 15, 'left', 0.75);
    if (this.wordT > 0) line(this.word, this.W / 2, 64, 30, 'center', clamp(this.wordT * 3), '#ffe08a', F.cap, 400);
    if (T.st === 'over' && this.over > 1.2 && T.due <= 0)
      line(
        E.input.dev === 'touch' ? 'Tap for another go' : 'Press the button for another go',
        this.W / 2,
        104,
        18,
        'center',
        0.7 + 0.3 * Math.sin(this.t * 4),
      );
    else if (T.st === 'lane' && T.vy === 0 && T.y < 0.08 && T.pull < 0.05 && this.t > 1)
      line(
        E.input.dev === 'touch' ? 'Hold, then let go' : 'Hold the button, then let go',
        this.W / 2,
        104,
        18,
        'center',
        0.7 + 0.3 * Math.sin(this.t * 4),
      );
  }
}
