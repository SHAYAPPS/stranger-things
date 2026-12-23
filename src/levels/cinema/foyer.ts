// The foyer, and behind it the corridor with one programme for every Lantern Night, and the stairs to the booth. One function makes it in both
// houses and on Main Street. Everything is written for somebody who has just come in from the street and looks along +z; the box office is behind him.
import * as THREE from 'three';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { clamp, lerp, noise2, PI, rng, smooth, TAU, V } from '../../core/util';
import type { LightDef, World } from '../../core/world';
import type { Builder } from '../../gfx/builder';
import { Builder as Kit } from '../../gfx/builder';
import { halo, pool } from '../../gfx/fx';
import { glow, mat } from '../../gfx/materials';
import * as N from '../../kit/int';
import { TINT } from './hall';
import { carpetTex } from './paper';
import { film, PROGRAMMES, programmeAtlas } from './posters';
import { algebraTex, piece, pricesTex, streetTex, upTheHillTex, type Piece } from './foyerart';
const paintM = () => mat(null, { rough: 0.6, key: 'cinpaint' }),
  enamel = () => mat(null, { rough: 0.32, key: 'cinenamel' }),
  brass = () => mat(null, { rough: 0.3, metal: 0.85, key: 'cinbrass' }),
  iron = () => mat(null, { rough: 0.42, metal: 0.35, key: 'ciniron' }),
  wood = () => mat('wood', { rough: 0.55, bump: 0.5 }),
  board = () => mat('board', { rough: 0.7, bump: 0.5 }),
  plaster = () => mat('plaster', { rough: 0.95 }),
  plush = () => mat('fabric', { rough: 0.95, bump: 0.7 }),
  glass = () => mat(null, { rough: 0.05, transparent: true, opacity: 0.14, env: 2.2, key: 'cinglass' });
/** the plan of it: half the width, the street, the hall, the ceiling; the corridor and the stairs lie on the side of +x */
export const FO = {
  X: 4.8,
  z0: -6.1,
  z1: -0.24,
  H: 2.86,
  door: 2.85,
  dw: 1.7,
  dh: 2.2,
  hall: 2.3,
  hw: 1.44,
  hh: 2.14,
  cx: 10.9,
  c0: -5.95,
  c1: -4.75,
  s0: -4.6,
  s1: -3.3,
  up: 3.1,
  sx: 9.7,
  lx: 4.9,
};
export type Hole = [mid: number, w: number, y0: number, y1: number];
/** a wall seen from one side: it runs from a to b, and the side you see is on the left of somebody who walks that way... which is its +z */
export function face(
  b: Builder,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  y: number,
  H: number,
  holes: Hole[],
  o: {
    low?: string;
    up: string;
    split?: number;
    lowM?: THREE.Material;
    upM?: THREE.Material;
    trim?: string;
    foot?: string;
    solid?: boolean;
    t?: number;
    tile?: number;
  },
) {
  const L = Math.hypot(bx - ax, bz - az),
    yaw = Math.atan2(-(bz - az), bx - ax),
    S = o.low ? (o.split ?? 1.02) : 0,
    k = o.tile ?? 2;
  b.push().t(ax, y, az).ry(yaw);
  const bit = (u0: number, u1: number, v0: number, v1: number) => {
    for (const [a, c, m, t] of [
      [v0, Math.min(v1, S), o.lowM || board(), o.low || ''],
      [Math.max(v0, S), v1, o.upM || plaster(), o.up],
    ] as const) {
      if (c - a < 0.004 || u1 - u0 < 0.004) continue;
      b.use(m, t);
      b.quad([u0, a, 0], [u1, a, 0], [u1, c, 0], [u0, c, 0], [u0 / k, a / k, u1 / k, a / k, u1 / k, c / k, u0 / k, c / k]);
    }
    if (o.solid !== false) b.solid((u0 + u1) / 2, v0, -(o.t ?? 0.14) / 2, u1 - u0, v1 - v0, o.t ?? 0.14);
  };
  let u = 0;
  const hs = [...holes].sort((p, q) => p[0] - q[0]);
  for (const [c, w, v0, v1] of hs) {
    bit(u, c - w / 2, 0, H);
    if (v0 > 0) bit(c - w / 2, c + w / 2, 0, v0);
    bit(c - w / 2, c + w / 2, v1, H);
    u = c + w / 2;
  }
  bit(u, L, 0, H);
  if (o.trim) {
    b.use(paintM(), o.trim);
    const rail = (v: number, h: number, d: number) => {
      let a = 0;
      for (const [c, w, v0, v1] of hs) {
        if (v + h < v0 || v > v1) continue;
        if (c - w / 2 - a > 0.02) b.box((a + c - w / 2) / 2, v, d / 2, c - w / 2 - a, h, d);
        a = c + w / 2;
      }
      if (L - a > 0.02) b.box((a + L) / 2, v, d / 2, L - a, h, d);
    };
    if (S) rail(S - 0.02, 0.08, 0.045);
    rail(H - 0.12, 0.12, 0.05);
    b.use(paintM(), o.foot || '#3a2a1e');
    rail(0, 0.13, 0.03);
    b.use(paintM(), o.trim);
    for (const [c, w, v0, v1] of hs) {
      for (const s of [1, -1]) b.box(c + s * (w / 2 + 0.04), v0, 0.02, 0.09, v1 - v0, 0.05, { r: 0.01 });
      b.box(c, v1, 0.02, w + 0.17, 0.09, 0.055, { r: 0.01 });
    }
  }
  b.pop();
}
/** a poster in its frame, middle at x, y. `up` a strip of paper pasted across it */
function framed(b: Builder, id: string | null, x: number, y: number, h: number, o: { lamp?: boolean; strip?: Piece; col?: string } = {}) {
  const w = (h * 340) / 510,
    c = o.col || '#a8803c';
  b.use(brass(), c);
  for (const s of [1, -1]) {
    b.box(x + s * (w / 2 + 0.035), y - h / 2 - 0.07, 0.022, 0.07, h + 0.14, 0.05, { r: 0.012 });
    b.box(x, y + s * (h / 2 + 0.035) - 0.035, 0.022, w, 0.07, 0.05, { r: 0.012 });
  }
  if (id) film(b, id, x, y, 0.012, h, o.lamp !== false);
  else {
    /* nothing in it but the cork, and where the drawing pins were */
    b.use(mat('kraft', { rough: 1 }), '#7f6a4c');
    b.pic(x, y, 0.01, w, h);
    b.use(iron(), '#a89a7a');
    for (const s of [1, -1]) for (const q of [1, -1]) b.box(x + s * (w / 2 - 0.03), y + q * (h / 2 - 0.03), 0.014, 0.012, 0.012, 0.006);
  }
  if (o.strip) {
    b.push()
      .t(x, y - h * 0.22, 0.017)
      .rz(0.2);
    piece(b, o.strip, 0, 0, 0, w * 0.98);
    b.pop();
  }
  /* a tube along the top, in a brass gutter */
  b.use(brass(), c);
  b.box(x, y + h / 2 + 0.12, 0.09, w * 0.78, 0.035, 0.07, { r: 0.012 });
  for (const s of [1, -1]) b.bar(x + s * w * 0.3, y + h / 2 + 0.14, 0.01, x + s * w * 0.3, y + h / 2 + 0.14, 0.09, 0.007, 6);
  b.use(glow('#ffe0ac', o.lamp === false ? 0.12 : 2.6));
  b.box(x, y + h / 2 + 0.112, 0.092, w * 0.7, 0.008, 0.03);
}
export interface Popcorn {
  p: THREE.Vector3;
  on: boolean;
  /** switch it on: the kettle warms up, then it begins, first one, then all of them. Resolves when a bag is full */
  pop(secs?: number): Promise<void>;
  tick(dt: number): void;
}
/** red and cream enamel, two wheels that touch the floor and two that do not */
export function popcorn(
  w: World,
  b: Builder,
  g: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  yaw: number,
  o: { deep?: boolean; tag?: string; lamp?: boolean } = {},
): Popcorn {
  b.push().t(x, y, z).ry(yaw);
  const W = 0.62,
    D = 0.46;
  b.use(enamel(), '#a3271f');
  b.box(0, 0, 0, W, 0.2, D, { r: 0.02 });
  b.box(0, 0.8, 0, W + 0.02, 0.09, D + 0.02, { r: 0.02 });
  b.use(enamel(), '#efe2c2');
  b.box(0, 0.2, 0, W - 0.04, 0.03, D - 0.04);
  b.box(0, 0.89, 0, W - 0.1, 0.09, D - 0.08, { r: 0.03 });
  piece(b, 'popcorn', 0, 0.842, D / 2 + 0.013, 0.46);
  b.use(brass(), '#c8a24e');
  for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * (W / 2 - 0.022), 0.2, q * (D / 2 - 0.022), 0.028, 0.6, 0.028, { r: 0.008 });
  b.use(glass());
  b.pic(0, 0.5, D / 2 - 0.016, W - 0.06, 0.6);
  for (const s of [1, -1]) {
    b.push()
      .t(s * (W / 2 - 0.016), 0.5, 0)
      .ry((s * PI) / 2);
    b.pic(0, 0, 0, D - 0.06, 0.6);
    b.pop();
  }
  /* the kettle hangs from the lid on a hook and tips */
  b.use(iron(), '#8d8f8a');
  b.bar(0, 0.8, 0, 0, 0.7, 0, 0.008, 6);
  b.push().t(0.02, 0.57, 0).rz(-0.16);
  b.lathe(
    0,
    0,
    0,
    [
      [0.05, 0],
      [0.09, 0.02],
      [0.1, 0.09],
      [0.103, 0.11],
      [0.095, 0.11],
      [0.02, 0.13],
      [0, 0.132],
    ],
    18,
  );
  b.use(wood(), '#3a2418');
  b.bar(0.1, 0.07, 0, 0.2, 0.085, 0, 0.011, 6);
  b.pop();
  /* what lies there already: a heap, higher where it fell */
  const heap = mat(null, { rough: 0.95, key: 'cincorn', emissive: '#ffb45a', ei: o.deep ? 0.02 : 0.1 }),
    r = rng(77);
  const kern = (B: Builder, X: number, Y: number, Z: number, s: number) => {
    B.use(heap, r.pick(o.deep ? ['#a8b09a', '#98a48c', '#b4b8a0'] : ['#fff1c8', '#ffe6a4', '#fff8e2', '#f6d78e']));
    B.push()
      .t(X, Y, Z)
      .ry(r() * 6)
      .rx(r() * 6);
    B.box(-0.35 * s, -0.4 * s, 0, s, s * 0.8, s * 0.9, { r: s * 0.35 });
    B.box(0.35 * s, -0.3 * s, 0.2 * s, s * 0.8, s * 0.9, s * 0.8, { r: s * 0.32 });
    B.pop();
  };
  b.use(heap, o.deep ? '#8f9a84' : '#f4dc98');
  b.surf(10, 8, (u, v) => {
    const X = (u - 0.5) * (W - 0.07),
      Z = (0.5 - v) * (D - 0.07);
    return [X, 0.235 + 0.12 * Math.exp(-(X * X * 14 + Z * Z * 22)) + 0.018 * noise2(X * 40, Z * 40), Z];
  });
  if (!o.deep)
    for (let i = 0; i < 120; i++) {
      const X = r.s() * (W / 2 - 0.05),
        Z = r.s() * (D / 2 - 0.05);
      kern(b, X, 0.245 + 0.12 * Math.exp(-(X * X * 14 + Z * Z * 22)), Z, r.r(0.011, 0.017));
    }
  /* scoop, bags, and a card */
  b.use(iron(), '#a8aaa4');
  b.push().t(0.19, 0.3, 0.12).ry(0.7).rx(-0.5);
  b.cyl(0, 0, 0, 0.035, 0.045, 0.11, 10);
  b.pop();
  for (let i = 0; i < 4; i++) {
    b.push()
      .t(-W / 2 - 0.12, 0.0 + i * 0.006, -0.06 + i * 0.012)
      .ry(0.2 + i * 0.05);
    piece(b, 'bag', 0, 0.12, 0, 0.13);
    b.pop();
  }
  const L = w.light(0, 0.72, 0.1, '#ffc070', o.deep ? 0.6 : 2.6, 2.6, { tag: o.tag, on: o.lamp !== false }),
    bulb = glow('#ffd08a', o.deep ? 0.7 : 3.6),
    bm = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), bulb);
  bm.position.copy(b.world(0.2, 0.75, 0));
  L.mesh = bm;
  g.add(bm);
  /* the ones that are in the air */
  const K = new Kit();
  kern(K, 0, 0, 0, 0.015);
  const n = 34,
    im = new THREE.InstancedMesh(K.merged(), heap, n),
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    eu = new THREE.Euler(),
    base = b.M.clone(),
    one = V(1, 1, 1),
    fly = Array.from({ length: n }, () => ({ t: 9, x: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0 }));
  im.frustumCulled = false;
  im.visible = false;
  g.add(im);
  b.pop();
  const P: Popcorn = { p: V(0, 0.5, 0).applyMatrix4(base), on: false, async pop() {}, tick() {} };
  let heat = 0,
    due = 0,
    until = 0,
    done: (() => void) | null = null,
    snd = 0;
  P.pop = (secs = 5.5) => {
    P.on = true;
    until = secs;
    return new Promise((res) => (done = res));
  };
  P.tick = (dt) => {
    if (P.on) {
      heat = Math.min(1, heat + dt / 2.4);
      if (heat > 0.35) until -= dt;
      if (until <= 0) {
        P.on = false;
        done?.();
        done = null;
      }
    } else heat = Math.max(0, heat - dt / 0.8);
    im.visible = heat > 0 || fly.some((f) => f.t < 1.2);
    if (!im.visible) return;
    due -= dt * (o.deep ? 2 : 1 + heat * heat * 26) * (heat > 0.3 ? 1 : 0);
    snd -= dt;
    fly.forEach((f, i) => {
      if (f.t > 1.2 && due <= 0 && heat > 0.3) {
        due += 0.5 + r();
        Object.assign(f, {
          t: 0,
          x: 0.02,
          z: 0,
          vx: r.s() * (o.deep ? 0.05 : 0.42),
          vy: o.deep ? 0.1 : r.r(0.5, 1.15),
          vz: r.s() * (o.deep ? 0.05 : 0.3),
          s: r() * 9,
        });
        if (snd <= 0) {
          A.sfx(o.deep ? 'bubble' : 'pop', { p: P.p, v: o.deep ? 0.12 : r.r(0.1, 0.24), r: r.r(0.8, 1.5) });
          snd = 0.045;
        }
      }
      f.t += dt * (o.deep ? 0.25 : 1);
      let X = f.x + f.vx * f.t,
        Z = f.z + f.vz * f.t,
        Y = 0.7 + f.vy * f.t - (o.deep ? -0.15 : 2.9) * f.t * f.t;
      X = clamp(X, -W / 2 + 0.04, W / 2 - 0.04);
      Z = clamp(Z, -D / 2 + 0.04, D / 2 - 0.04);
      const fl = 0.245 + 0.12 * Math.exp(-(X * X * 14 + Z * Z * 22));
      Y = clamp(Y, fl, 0.79);
      M.compose(V(X, f.t > 1.2 ? -9 : Y, Z), Q.setFromEuler(eu.set(f.s + f.t * 9, f.s * 2, f.t * 5)), one).premultiply(base);
      im.setMatrixAt(i, M);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  return P;
}
/** one leaf of a street door, middle of its foot at x, z. Wood, two panes, and brass where a hand goes */
export function leaf(b: Builder, x: number, z: number, wd = FO.dw / 2 - 0.02) {
  b.push().t(x, 0, z);
  b.use(wood(), '#5a3320');
  for (const e of [1, -1]) b.box(e * (wd / 2 - 0.05), 0.01, 0, 0.1, FO.dh - 0.02, 0.045, { r: 0.008 });
  b.box(0, 0.01, 0, wd - 0.2, 0.26, 0.045);
  b.box(0, FO.dh - 0.13, 0, wd - 0.2, 0.12, 0.045);
  b.box(0, 0.98, 0, wd - 0.2, 0.09, 0.04);
  b.use(brass(), '#c8a24e');
  for (const e of [1, -1]) {
    b.box(0, 1.0, e * 0.05, wd - 0.16, 0.045, 0.03, { r: 0.012 });
    b.box(0, 0.02, e * 0.026, wd - 0.2, 0.2, 0.004);
  }
  b.use(glass());
  b.pic(0, 0.62, 0.004, wd - 0.2, 0.72);
  b.pic(0, 1.57, 0.004, wd - 0.2, 1.0);
  b.pop();
}
/** The box office: a ledge, a glass front (the wall it stands behind has that), a stool, a lamp, and whatever Marisol is doing instead */
export function kiosk(w: World, b: Builder, o: { deep?: boolean; tag?: string; on?: boolean } = {}): LightDef {
  const deep = !!o.deep;
  const kz = -4.92,
    KX = 0.95;
  for (const s of [1, -1]) {
    b.push()
      .t(s * KX, 0, (kz + FO.z0) / 2)
      .ry((s * PI) / 2);
    const L = kz - FO.z0;
    b.use(paintM(), deep ? '#5f6f60' : '#2f6a5e');
    b.surf(52, 1, (u, v) => [(u - 0.5) * L, v * 0.98, 0.012 + 0.022 * Math.abs(Math.sin(u * 13 * PI))]);
    b.box(0, 0, -0.012, L, 0.98, 0.03);
    b.use(wood(), '#6a4126');
    b.box(0, 0.97, 0.0, L + 0.06, 0.05, 0.16, { r: 0.012 });
    b.use(brass(), '#c8a24e');
    for (const e of [1, -1]) b.box((e * L) / 2, 1.02, 0, 0.05, 1.08, 0.05, { r: 0.012 });
    b.use(glass());
    b.pic(0, 1.55, 0.004, L - 0.05, 1.06);
    b.use(paintM(), TINT[deep ? 'lyric' : 'vista'].trim);
    b.box(0, 2.1, 0.0, L + 0.12, 0.3, 0.1, { r: 0.02 });
    b.pop();
    b.solid(s * KX, 0, (kz + FO.z0) / 2, 0.08, 2.3, kz - FO.z0, { nocam: true });
  }
  /* the side towards the foyer: half a door, which is always open, because she needs the air */
  b.use(paintM(), TINT[deep ? 'lyric' : 'vista'].trim);
  b.box(0, 2.1, kz, 2 * KX + 0.1, 0.3, 0.1, { r: 0.02 });
  piece(b, 'tickets', 0, 2.25, kz + 0.052, 1.0);
  b.use(paintM(), deep ? '#5f6f60' : '#2f6a5e');
  b.box(-0.62, 0, kz, 0.66, 0.98, 0.05);
  b.push()
    .t(0.28 + 0.6, 0, kz)
    .ry(-1.9);
  b.box(-0.3, 0.02, 0, 0.6, 0.95, 0.035, { r: 0.01 });
  b.use(brass(), '#c8a24e');
  b.sphere(-0.54, 0.86, 0.03, 0.02);
  b.pop();
  b.solid(-0.62, 0, kz, 0.66, 1, 0.08, { nocam: true });
  /* the ledge: what a ticket window needs, and what she needs */
  b.use(wood(), '#7a4e2c');
  b.box(0, 0.94, FO.z0 + 0.2, 1.84, 0.045, 0.42, { r: 0.012 });
  b.use(iron(), '#8d8f8a');
  b.box(0, 0.985, FO.z0 + 0.14, 0.3, 0.02, 0.2, { r: 0.008 });
  b.use(enamel(), '#9a2c22');
  b.box(-0.5, 0.985, FO.z0 + 0.2, 0.26, 0.12, 0.22, { r: 0.015 });
  b.use(brass(), '#c8a24e');
  b.cyl(-0.5, 1.105, FO.z0 + 0.2, 0.02, 0.02, 0.012, 10);
  b.use(mat('kraft', { rough: 1 }), '#e0885a');
  b.push()
    .t(-0.82, 0.985 + 0.05, FO.z0 + 0.2)
    .rz(PI / 2);
  b.cyl(0, 0, 0, 0.05, 0.05, 0.03, 16);
  b.pop();
  b.use(mat(null, { map: algebraTex(), rough: 0.9, key: 'cinalgebra' }));
  b.push()
    .t(0.42, 0.996, FO.z0 + 0.25)
    .ry(PI + 0.16)
    .rx(-PI / 2);
  b.pic(0, 0, 0, 0.42, 0.29);
  b.pop();
  b.use(enamel(), '#3a4a6a');
  b.push()
    .t(0.42, 0.985, FO.z0 + 0.25)
    .ry(PI + 0.16);
  b.box(0, 0, 0, 0.44, 0.009, 0.31, { r: 0.003 });
  b.use(wood(), '#d8a02c');
  b.push()
    .t(0.03, 0.017, 0.06)
    .ry(0.8)
    .rz(PI / 2);
  b.cyl(0, -0.08, 0, 0.0045, 0.0045, 0.16, 6);
  b.pop();
  b.pop();
  N.stool(w, [0.1, 0, FO.z0 + 0.72, 0], 0.66);
  const kl = N.lamp(w, [0.78, 0.985, FO.z0 + 0.12, -0.6], 'desk', {
    i: deep ? 1.6 : 4,
    r: 2.8,
    tag: o.tag,
    on: o.on ?? true,
    shade: '#2f5a4a',
    c: '#ffcf8a',
  });
  return kl;
}
export interface FoyerO {
  id: 'vista' | 'lyric';
  /** under water: things float up, and one of the frames says what is coming */
  deep?: boolean;
  /** moving parts are hung here */
  g: THREE.Object3D;
  /** are the lamps burning? Without it only the box office and the popcorn machine are */
  lit?: boolean;
  /** on Main Street: the doors into the hall are shut (there is a picture on, or none), and the corridor is roped off */
  town?: boolean;
  /** what is seen through the glass of the street doors. Left out in the town, where the street is */
  street?: boolean;
}
export interface Foyer {
  popcorn: Popcorn;
  /** the board that has creaked since 1952, in world coordinates */
  creak: THREE.Vector3;
  lamps: LightDef[];
  /** a place in it, in world coordinates */
  at(x: number, y: number, z: number): THREE.Vector3;
}
/** b stands in the middle of the hall's back wall, on the floor, and looks into the hall */
export function foyer(w: World, b: Builder, o: FoyerO): Foyer {
  const T = TINT[o.id],
    deep = !!o.deep,
    X = FO.X,
    H = FO.H,
    id = o.id,
    r = rng(deep ? 33 : 52),
    cp = mat(null, { map: carpetTex(), rough: 1, key: 'cincarpet' }),
    M0 = b.M.clone(),
    at = (x: number, y: number, z: number) => V(x, y, z).applyMatrix4(M0),
    yaw0 = Math.atan2(-M0.elements[2], M0.elements[0]),
    mark = (n: string, x: number, z: number, yaw: number, y = 0) => {
      const p = at(x, y, z);
      w.mark(id + '.' + n, p.x, p.z, yaw + yaw0, p.y);
    },
    W1 = { low: T.dado, up: deep ? '#93a499' : '#c9a883', trim: T.trim },
    lamps: LightDef[] = [];
  /* ---- floor and ceiling */
  b.use(cp, deep ? '#8f9a90' : '#ffffff');
  b.surf(
    14,
    8,
    (u, v) => {
      const x = lerp(-X, X, u),
        z = lerp(FO.z1 + 0.24, -5.2, v);
      return [x, 0.004 + (deep ? 0.05 * smooth(3.2, 4.8, Math.abs(x)) + 0.02 * noise2(x * 2, z * 2) : 0), z];
    },
    { us: (2 * X) / 1.4, vs: 5.1 / 1.4 },
  );
  b.use(mat('tile', { rough: 0.5 }), deep ? '#7a8a80' : '#c8b490');
  b.quad([-X, 0.003, -5.2], [X, 0.003, -5.2], [X, 0.003, FO.z0], [-X, 0.003, FO.z0]);
  b.use(brass(), '#a8925c');
  b.box(0, 0, -5.2, 2 * X, 0.01, 0.05);
  b.use(mat(null, { rough: 0.95, key: 'cinrubber' }), '#22201e');
  for (const s of [1, -1]) b.box(s * FO.door, 0.003, -5.66, 1.6, 0.012, 0.72, { r: 0.005 });
  b.use(plaster(), deep ? '#a8b0a2' : '#e4d6b4');
  b.quad([-X, H, FO.z0], [X, H, FO.z0], [X, H, FO.z1], [-X, H, FO.z1]);
  /* ---- the four walls */
  face(
    b,
    -X,
    FO.z0,
    X,
    FO.z0,
    0,
    H,
    [
      [X - FO.door, FO.dw, 0, FO.dh],
      [X, 1.9, 0.98, 2.08],
      [X + FO.door, FO.dw, 0, FO.dh],
    ],
    W1,
  );
  face(
    b,
    X,
    FO.z1,
    -X,
    FO.z1,
    0,
    H,
    [
      [X - FO.hall, FO.hw, 0, FO.hh],
      [X + FO.hall, FO.hw, 0, FO.hh],
    ],
    { ...W1, t: 0.1 },
  );
  face(b, -X, FO.z1, -X, FO.z0, 0, H, [], W1);
  face(b, X, FO.z0, X, FO.z1, 0, H, [[(FO.c0 + FO.c1) / 2 - FO.z0, 1.12, 0, 2.12]], W1);
  /* ---- the street: two pairs of doors with brass across them */
  if (!o.town) {
    for (const s of [1, -1]) for (const q of [1, -1]) leaf(b, s * FO.door + q * FO.dw * 0.25, FO.z0 - 0.03);
    b.solid(0, 0, FO.z0 - 0.1, 2 * X, H, 0.14, { nocam: true });
  }
  if (o.street !== false && !o.town) {
    b.use(glow('#ffffff', deep ? 0.8 : 1.15, { map: streetTex(deep) }));
    b.pic(0, 1.35, FO.z0 - 1.5, 12.4, 3.1);
    /* the afternoon lies on the tiles; below, what shines in through the glass has no moths */
    for (const s of [1, -1])
      lamps.push(w.light(s * FO.door, 1.7, FO.z0 + 0.5, deep ? '#ffd9a0' : '#bfd0dc', deep ? 2.2 : 5, deep ? 4 : 5.5, { tag: id + '.street' }));
    const pl = pool(deep ? '#8a6a3c' : '#9fb4c0', 2.1, deep ? 0.22 : 0.3);
    for (const s of [1, -1]) {
      const q = s > 0 ? pl : pl.clone();
      q.position.copy(at(s * FO.door, 0.014, FO.z0 + 1.1));
      o.g.add(q);
    }
  }
  /* ---- the box office stands in the middle and looks both ways. On Main Street the front has it, because it is there when the rest is shut */
  if (!o.town) lamps.push(kiosk(w, b, { deep, tag: id + '.tickets' }));
  /* ---- the counter: sweets under glass, a till, three taps, and the machine */
  const cx = -3.66,
    c0 = -5.0,
    c1 = -1.5,
    cl = c1 - c0,
    cm = (c0 + c1) / 2;
  b.use(paintM(), deep ? '#7a5a4c' : '#9a3a2c');
  b.push()
    .t(cx + 0.27, 0, cm)
    .ry(PI / 2);
  b.surf(84, 1, (u, v) => [(u - 0.5) * cl, 0.1 + v * 0.86, 0.012 + 0.02 * Math.abs(Math.sin(u * 21 * PI))]);
  b.pop();
  b.box(cx, 0.1, cm, 0.54, 0.86, cl);
  b.use(paintM(), '#241a16');
  b.box(cx - 0.02, 0, cm, 0.48, 0.1, cl - 0.04);
  b.use(wood(), '#7a4e2c');
  b.box(cx, 0.95, cm, 0.64, 0.05, cl + 0.06, { r: 0.016 });
  b.use(brass(), '#c8a24e');
  b.tube(
    [
      [cx + 0.36, 0.2, c0 + 0.1],
      [cx + 0.36, 0.2, c1 - 0.1],
    ],
    0.018,
    8,
  );
  for (const z of [c0 + 0.3, cm, c1 - 0.3]) b.bar(cx + 0.28, 0.2, z, cx + 0.36, 0.2, z, 0.01, 6);
  b.solid(cx, 0, cm, 0.62, 1.0, cl, { nocam: true });
  /* the case of sweets */
  b.push()
    .t(cx + 0.02, 1.0, -4.2)
    .ry(PI / 2);
  b.use(brass(), '#c8a24e');
  for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * 0.72, 0, q * 0.22, 0.02, 0.3, 0.02);
  b.box(0, 0.3, 0, 1.48, 0.02, 0.48, { r: 0.006 });
  b.use(glass());
  b.pic(0, 0.15, 0.23, 1.44, 0.3);
  const SW: Piece[] = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'];
  for (let i = 0; i < 8; i++) {
    const n = deep ? r.i(1, 2) : r.i(2, 4);
    for (let k = 0; k < n; k++) {
      b.push()
        .t(-0.62 + i * 0.177, 0.005 + (k % 2) * 0.095, 0.1 - Math.floor(k / 2) * 0.13)
        .ry(r.r(-0.08, 0.08))
        .rx(-0.12);
      piece(b, SW[i], 0, 0.048, 0.016, 0.15);
      b.use(mat('kraft', { rough: 1 }), '#c8b48a');
      b.box(0, 0, 0, 0.15, 0.095, 0.03);
      b.pop();
    }
  }
  b.pop();
  /* till */
  b.push()
    .t(cx - 0.03, 1.0, -3.05)
    .ry(-PI / 2);
  b.use(enamel(), '#6a4a34');
  b.prism(
    [
      [-0.2, 0],
      [0.2, 0],
      [0.2, 0.1],
      [0.06, 0.2],
      [0.02, 0.42],
      [-0.2, 0.42],
    ],
    -0.2,
    0.2,
  );
  b.use(brass(), '#c8a24e');
  b.box(-0.09, 0.42, 0, 0.22, 0.02, 0.42, { r: 0.006 });
  b.pop();
  b.push()
    .t(cx - 0.03, 1.0, -3.05)
    .ry(PI / 2);
  piece(b, 'nosale', 0, 0.34, 0.205, 0.3);
  b.pop();
  /* taps */
  b.push()
    .t(cx, 1.0, -1.86)
    .ry(PI / 2);
  b.use(enamel(), '#efe2c2');
  b.box(0, 0, -0.06, 0.5, 0.36, 0.26, { r: 0.05 });
  b.use(iron(), '#8d8f8a');
  b.box(0, 0, 0.12, 0.46, 0.03, 0.14, { r: 0.006 });
  piece(b, 'taps', 0, 0.27, 0.072, 0.44);
  for (const s of [-1, 0, 1]) {
    b.use(iron(), '#b8bab4');
    b.bar(s * 0.15, 0.17, 0.05, s * 0.15, 0.17, 0.12, 0.012, 6);
    b.bar(s * 0.15, 0.17, 0.115, s * 0.15, 0.13, 0.12, 0.01, 6);
    b.use(enamel(), ['#c8702c', '#5a3a6a', '#4a3024'][s + 1]);
    b.bar(s * 0.15, 0.18, 0.1, s * 0.15, 0.245, 0.12, 0.012, 6);
  }
  b.pop();
  const pc = popcorn(w, b, o.g, cx - 0.01, 1.0, -2.45, PI / 2, { deep, tag: id + '.popcorn' });
  /* cups, upside down in towers */
  for (let i = 0; i < 3; i++) {
    b.use(mat('kraft', { rough: 1 }), ['#e8dcc0', '#c8483a', '#e8dcc0'][i]);
    b.cyl(cx - 0.12 + (i % 2) * 0.1, 1.0, -3.42 + i * 0.09, 0.034, 0.04, 0.2 + i * 0.07, 12);
  }
  /* behind it: a shelf, boxes, the board with the prices */
  b.push()
    .t(-X, 0, -3.25)
    .ry(PI / 2);
  b.use(wood(), '#6a4126');
  for (const y of [1.12, 1.46]) b.box(0, y, 0.13, 3.0, 0.03, 0.24, { r: 0.006 });
  for (let i = 0; i < 26; i++) {
    const y = i < 14 ? 1.15 : 1.49,
      q = i < 14 ? i : i - 14;
    if (r() < 0.12) continue;
    b.push()
      .t(-1.4 + q * 0.214 + (i > 13 ? 0.1 : 0), y, 0.12)
      .ry(r.r(-0.06, 0.06));
    piece(b, SW[(i * 5 + 2) % 8], 0, 0.06, 0.036, 0.19);
    b.use(mat('kraft', { rough: 1 }), '#c8b48a');
    b.box(0, 0, 0, 0.19, 0.12, 0.07);
    b.pop();
  }
  b.use(wood(), '#4a2c1c');
  b.box(0, 1.79, 0.02, 2.1, 0.86, 0.04, { r: 0.01 });
  b.use(mat(null, { map: pricesTex(), rough: 0.8, key: 'cinprices', emissive: '#ffffff', ei: 0.35, emissiveMap: pricesTex() }));
  b.pic(0, 2.22, 0.043, 2.0, 0.78);
  b.pop();
  /* ---- posters */
  const S = o.lit !== false || !o.town;
  b.push()
    .t(0, 0, FO.z1 - 0.005)
    .ry(PI);
  if (deep) {
    framed(b, 'sheriff', 1.04, 1.55, 1.24);
    framed(b, 'fourteen', 0, 1.6, 1.38);
    framed(b, 'moon', -1.04, 1.55, 1.24, { strip: 'nov2' });
    framed(b, 'geese', 3.93, 1.55, 1.2);
    framed(b, 'piano', -3.93, 1.55, 1.2);
    piece(b, 'next', 0, 2.55, 0.03, 0.7);
  } else {
    framed(b, 'piano', 1.04, 1.55, 1.24, { lamp: S });
    framed(b, 'tenant', 0, 1.6, 1.38, { lamp: S, strip: 'late' });
    framed(b, 'moon', -1.04, 1.55, 1.24, { lamp: S });
    framed(b, 'petunia', 3.93, 1.55, 1.2, { lamp: S });
    framed(b, 'supper', -3.93, 1.55, 1.2, { lamp: S });
  }
  b.pop();
  b.push()
    .t(X, 0, -2.1)
    .ry(-PI / 2);
  /* over the sofa */
  framed(b, deep ? 'tea' : 'geese', -0.62 - 0.88, 1.72, 1.12, { lamp: S });
  framed(b, deep ? null : 'sheriff', 0.42 - 0.88, 1.72, 1.12, { lamp: S });
  /* and beside it, under glass: the way the seats came here */
  b.use(wood(), '#4a2c1c');
  b.box(1.16, 1.17, 0.02, 0.98, 0.76, 0.035, { r: 0.008 });
  b.use(mat(null, { map: upTheHillTex(), rough: 0.35, key: 'cinhill' }), deep ? '#7f8a80' : '#ffffff');
  if (deep) piece(b, 'glove', 1.16, 1.55, 0.041, 0.42);
  else b.pic(1.16, 1.55, 0.041, 0.9, 0.68);
  b.pop();
  b.push()
    .t(-X, 0, -0.86)
    .ry(PI / 2);
  if (deep) framed(b, 'hats', 0, 1.55, 1.1);
  else framed(b, 'step', 0, 1.55, 1.1, { lamp: S });
  b.pop();
  b.push().t(0, 0, FO.z0 + 0.005);
  for (const s of [1, -1]) framed(b, deep ? null : s > 0 ? 'tea' : 'rain', s * 1.46, 1.55, 1.06, { lamp: S });
  b.pop();
  if (!deep) {
    b.push()
      .t(3.2, 0, FO.z1 - 0.006)
      .ry(PI);
    piece(b, 'glove', 0.02, 1.5, 0.02, 0.24);
    b.pop();
  }
  /* ---- somewhere to wait for somebody who is late */
  N.couch(w, [4.3, 0, -3.13, -PI / 2], 1.95, deep ? '#7a4a48' : '#8a2f34');
  b.use(brass(), '#c8a24e');
  b.lathe(
    4.45,
    0,
    -1.92,
    [
      [0.14, 0],
      [0.13, 0.02],
      [0.02, 0.05],
      [0.018, 0.52],
      [0.05, 0.56],
      [0.13, 0.58],
      [0.14, 0.62],
      [0.12, 0.62],
      [0.11, 0.6],
      [0, 0.6],
    ],
    18,
  );
  b.use(mat('kraft', { rough: 1 }), '#d8cba8');
  b.cyl(4.45, 0.592, -1.92, 0.11, 0.11, 0.012, 16);
  b.solid(4.45, 0, -1.92, 0.2, 0.6, 0.2, { nocam: true });
  /* a fountain that has said COLD since the day it stopped */
  b.push()
    .t(X, 0, -0.62)
    .ry(-PI / 2);
  b.use(enamel(), deep ? '#8f9a8c' : '#e4e0cc');
  b.box(0, 0.02, 0.16, 0.34, 0.86, 0.3, { r: 0.03 });
  b.use(iron(), '#9a9c96');
  b.box(0, 0.88, 0.16, 0.36, 0.03, 0.32, { r: 0.012 });
  b.tube(
    [
      [0.09, 0.9, 0.12],
      [0.09, 0.97, 0.12],
      [0.04, 0.985, 0.13],
    ],
    0.009,
    6,
  );
  piece(b, 'cold', 0, 0.62, 0.312, 0.2);
  b.solid(0, 0, 0.16, 0.34, 0.95, 0.32, { nocam: true });
  b.pop();
  /* ---- a queue made of brass and rope, for the two weeks of the year when there is one */
  const post = (x: number, z: number) => {
    b.use(brass(), '#c8a24e');
    b.lathe(
      x,
      0,
      z,
      [
        [0.15, 0],
        [0.15, 0.012],
        [0.05, 0.035],
        [0.018, 0.06],
        [0.018, 0.86],
        [0.03, 0.87],
        [0.034, 0.9],
        [0.022, 0.93],
        [0, 0.94],
      ],
      16,
    );
    b.solid(x, 0, z, 0.1, 0.9, 0.1, { nocam: true });
  };
  const rope = (ax: number, az: number, bx: number, bz: number) => {
    const p: number[][] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      p.push([lerp(ax, bx, t), 0.84 - (deep ? -0.16 : 0.2) * Math.sin(t * PI), lerp(az, bz, t)]);
    }
    b.use(plush(), deep ? '#7a3f3c' : '#8a2f2c');
    b.tube(p, 0.018, 7);
  };
  post(-2.35, -4.75);
  post(-2.35, -2.95);
  rope(-2.35, -4.75, -2.35, -2.95);
  w.phys.box(at(-2.35, 0, -3.85).x, at(-2.35, 0, -3.85).z, 0.06, 1.8, at(0, 0, 0).y, at(0, 0.9, 0).y, 0, { nocam: true });
  /* ---- the way in: heavy cloth, tied back, so that the street never gets as far as the picture */
  if (!o.town) {
    b.use(mat('curtain', { rough: 0.95, side: THREE.DoubleSide }), deep ? '#6f4a40' : '#7a2c28');
    for (const d of [1, -1])
      for (const s of [1, -1])
        b.surf(
          20,
          8,
          (u, v) => {
            const y = lerp(FO.hh, 0.03, v),
              tie = smooth(0.3, 0.6, v) * (1 - smooth(0.62, 1, v) * 0.7),
              ww = lerp(0.6, 0.2, tie),
              f = Math.sin(u * TAU * 4 + v);
            return [
              d * FO.hall + s * (FO.hw / 2 - u * ww),
              y + (deep ? 0.12 * u * v : 0),
              -0.13 + 0.04 * f * (1 - tie * 0.5) + (deep ? 0.12 * Math.sin(v * 2.4) * u : 0),
            ];
          },
          { us: 0.7, vs: 1 },
        );
    b.use(brass(), '#c8a24e');
    for (const d of [1, -1])
      b.tube(
        [
          [d * FO.hall - FO.hw / 2, FO.hh - 0.03, -0.13],
          [d * FO.hall + FO.hw / 2, FO.hh - 0.03, -0.13],
        ],
        0.014,
        8,
      );
  } else {
    /* on Main Street the hall is behind two pairs of padded doors with a round window in each */
    for (const d of [1, -1])
      for (const q of [1, -1]) {
        b.push()
          .t(d * FO.hall + q * 0.355, 0, FO.z1 + 0.05)
          .ry(PI);
        b.use(plush(), '#6f2a26');
        b.box(0, 0.02, 0, 0.7, FO.hh - 0.03, 0.06, { r: 0.02 });
        b.use(brass(), '#c8a24e');
        b.push()
          .t(0, 1.52, 0.035)
          .rx(PI / 2);
        b.lathe(
          0,
          0,
          0,
          [
            [0.13, 0],
            [0.13, 0.012],
            [0.105, 0.014],
            [0.1, 0],
          ],
          20,
        );
        b.pop();
        b.box(0, 0.06, 0.034, 0.56, 0.2, 0.004);
        b.box(q * -0.24, 0.95, 0.045, 0.05, 0.26, 0.02, { r: 0.008 });
        b.use(glow('#ffe8c0', 0.5));
        b.pic(0, 1.52, 0.036, 0.19, 0.19);
        b.pop();
        b.solid(d * FO.hall + q * 0.355, 0, FO.z1 + 0.05, 0.72, FO.hh, 0.1);
      }
  }
  /* ---- one big lamp, like a drum with a star in it */
  const drum = b.world(0, H - 0.1, -2.9);
  b.use(brass(), '#c8a24e');
  b.push().t(0, H - 0.17, -2.9);
  b.lathe(
    0,
    0,
    0,
    [
      [0.5, 0],
      [0.53, 0.0],
      [0.53, 0.17],
      [0.5, 0.17],
    ],
    30,
  );
  b.pop();
  const dm = new THREE.Mesh(new THREE.CircleGeometry(0.5, 30), glow('#ffe2b0', deep ? 0.5 : 2.4));
  dm.rotation.x = PI / 2;
  dm.position.copy(drum);
  dm.position.y -= 0.06;
  o.g.add(dm);
  const on = !!o.lit;
  lamps.push(Object.assign(w.light(0, H - 0.45, -2.9, '#ffd9a4', deep ? 5 : 15, 8.5, { tag: id + '.foyer', on }), { mesh: dm }));
  /* ---- one board that speaks */
  const creak = at(1.35, 0, -1.7);
  let was = false;
  w.ups.push((dt) => {
    pc.tick(dt);
    const p = E.player.pos,
      now = Math.hypot(p.x - creak.x, p.z - creak.z) < 0.34 && Math.abs(p.y - creak.y) < 0.5;
    if (now && !was && E.world === w) A.sfx('creak', { p: creak, v: deep ? 0.2 : 0.4, r: 0.9 });
    was = now;
  });
  mark('door', FO.door, -5.3, 0);
  mark('door2', -FO.door, -5.3, 0);
  mark('foyer', 0, -2.4, 0);
  mark('counter', -4.38, -3.05, PI / 2);
  mark('till', -2.95, -3.05, -PI / 2);
  mark('popcorn', -2.95, -2.35, -PI / 2);
  mark('ticket', 0.1, -5.34, PI);
  mark('tickets', 0.25, -4.25, PI);
  mark('sofa1', 4.22, -3.6, -PI / 2, 0.5);
  mark('sofa2', 4.22, -2.68, -PI / 2, 0.5);
  mark('hall1', FO.hall, -0.95, 0);
  mark('hall2', -FO.hall, -0.95, 0);
  if (o.town) {
    /* a chain, a card, and as much of the corridor as can be seen past them */
    corridorEnd(b, T, deep);
  } else back(w, b, o, T, mark, lamps);
  return { popcorn: pc, creak, lamps, at };
}
/** the town's version: three steps of corridor and a rope across it */
function corridorEnd(b: Builder, T: (typeof TINT)['vista'], deep: boolean) {
  const x1 = FO.X + 1.4,
    c0 = FO.c0,
    c1 = FO.c1;
  const W2 = { low: T.dado, up: '#b8946c', trim: T.trim };
  b.use(mat(null, { map: carpetTex(), rough: 1, key: 'cincarpet' }));
  b.quad([FO.X, 0.004, c1], [x1, 0.004, c1], [x1, 0.004, c0], [FO.X, 0.004, c0], [0, 0, 1, 0, 1, 0.85, 0, 0.85]);
  b.use(plaster(), '#e4d6b4');
  b.quad([FO.X, 2.5, c0], [x1, 2.5, c0], [x1, 2.5, c1], [FO.X, 2.5, c1]);
  face(b, FO.X, c0, x1, c0, 0, 2.5, [], W2);
  face(b, x1, c1, FO.X, c1, 0, 2.5, [], W2);
  face(b, x1, c0, x1, c1, 0, 2.5, [], W2);
  programmes(b, x1, 2, deep);
  b.push()
    .t(x1 - 0.01, 0, (c0 + c1) / 2)
    .ry(-PI / 2);
  piece(b, 'booth', 0, 1.6, 0.02, 0.6);
  b.pop();
  b.use(plush(), '#8a2f2c');
  const p: number[][] = [];
  for (let i = 0; i <= 10; i++) p.push([FO.X + 0.05, 0.86 - 0.16 * Math.sin((i / 10) * PI), lerp(c0 + 0.05, c1 - 0.05, i / 10)]);
  b.tube(p, 0.018, 7);
  b.solid(FO.X + 0.05, 0, (c0 + c1) / 2, 0.1, 1, c1 - c0, { nocam: true });
}
/** four frames to a step, two on the left and two on the right, as far as there are years */
function programmes(b: Builder, x1: number, steps: number, deep: boolean) {
  const m = mat(null, { map: programmeAtlas(), rough: 0.85, key: 'cinprogs' });
  for (let k = 0; k < steps * 4; k++) {
    if (k > 35) break;
    const st = Math.floor(k / 4),
      q = k % 4,
      left = q < 2,
      x = FO.X + 0.42 + st * 0.6,
      y = q % 2 ? 1.33 : 1.74;
    if (x > x1 - 0.2) break;
    b.push()
      .t(x, y, left ? FO.c0 + 0.004 : FO.c1 - 0.004)
      .ry(left ? 0 : PI);
    b.use(wood(), k === 35 ? '#8a6a44' : '#4a2c1c');
    for (const s of [1, -1]) {
      b.box(s * 0.153, -0.165, 0.012, 0.024, 0.33, 0.024);
      b.box(0, s * 0.153 - 0.012, 0.012, 0.282, 0.024, 0.024);
    }
    if (k < PROGRAMMES.length) {
      const u = (k % 6) * 170,
        v = Math.floor(k / 6) * 170;
      b.use(m, deep ? '#9fb0a4' : '#ffffff');
      b.pic(0, 0, 0.006, 0.285, 0.285, (u + 1) / 1024, 1 - (v + 169) / 1024, (u + 169) / 1024, 1 - (v + 1) / 1024);
    }
    b.pop();
  }
}
/** the corridor, the turn, the stairs, the landing in front of the booth */
function back(
  w: World,
  b: Builder,
  o: FoyerO,
  T: (typeof TINT)['vista'],
  mark: (n: string, x: number, z: number, yaw: number, y?: number) => void,
  lamps: LightDef[],
) {
  const deep = !!o.deep,
    { c0, c1, s0, s1, cx, sx, lx, up, X } = FO,
    H = 2.5,
    top = 5.6,
    W2 = { low: T.dado, up: deep ? '#8b9d92' : '#b8946c', trim: T.trim },
    cp = mat(null, { map: carpetTex(), rough: 1, key: 'cincarpet' });
  b.use(cp, deep ? '#8f9a90' : '#ffffff');
  b.surf(12, 1, (u, v) => [lerp(X, cx, u), 0.004, lerp(c1, c0, v)], { us: 6.1 / 1.4, vs: 1.2 / 1.4 });
  b.surf(2, 2, (u, v) => [lerp(sx, cx, u), 0.004, lerp(s1, c1, v)], { us: 1.2 / 1.4, vs: 1.4 / 1.4 });
  b.use(plaster(), deep ? '#a8b0a2' : '#e4d6b4');
  b.quad([X, H, c0], [cx, H, c0], [cx, H, c1], [X, H, c1]);
  b.quad([3.5, top, s0], [cx, top, s0], [cx, top, s1], [3.5, top, s1]);
  face(b, X, c0, cx, c0, 0, H, [], W2);
  face(b, sx, c1, X, c1, 0, H, [], W2);
  face(b, cx, c0, cx, s1, 0, top, [[0.56, 0.86, 0, 2.04]], { ...W2, split: 1.02 });
  /* over the opening between the corridor and the turn */
  b.use(plaster(), W2.up);
  b.box((sx + cx) / 2, H, (c1 + s0) / 2, cx - sx, top - H, s0 - c1);
  /* the end of the wall between corridor and stairs */
  b.use(paintM(), T.trim);
  b.box(sx, 0, (c1 + s0) / 2, 0.09, H, s0 - c1 + 0.05, { r: 0.015 });
  /* the office, where the sums are done */
  b.push()
    .t(cx + 0.03, 0, c0 + 0.56)
    .ry(-PI / 2);
  b.use(wood(), '#6a4126');
  b.box(0, 0, 0, 0.84, 2.03, 0.05, { r: 0.01 });
  b.use(glow(deep ? '#5a8a80' : '#ffd9a0', deep ? 0.3 : 0.9));
  b.pic(0, 1.45, 0.028, 0.56, 0.78);
  piece(b, 'office', 0, 1.5, 0.031, 0.42);
  b.solid(0, 0, 0, 1, 2.1, 0.1);
  b.use(brass(), '#c8a24e');
  b.sphere(0.33, 0.98, 0.06, 0.03);
  b.pop();
  /* stairs: sixteen, and every one of them has been climbed with a can of film under each arm */
  const n = 16,
    run = (sx - lx) / n,
    rise = up / n,
    zm = (s0 + s1) / 2,
    sw = s1 - s0;
  for (let i = 0; i < n; i++) {
    const x = sx - run * (i + 0.5);
    b.use(wood(), deep ? '#5f5042' : '#6e4a2e');
    b.box(x, rise * i, zm, run + 0.025, rise, sw, {});
    b.use(cp, deep ? '#8f9a90' : '#ffffff');
    b.box(x, rise * (i + 1), zm, run + 0.03, 0.008, 0.76);
    b.box(x + run / 2 + 0.012, rise * i + 0.01, zm, 0.008, rise, 0.76);
    b.use(brass(), '#a8925c');
    b.box(x + run / 2 + 0.024, rise * (i + 1) - 0.004, zm, 0.02, 0.018, 0.8);
  }
  const p = b.world((sx + lx) / 2, 0, zm),
    e = b.M.elements,
    yaw = Math.atan2(-e[2], e[0]);
  /* a ramp goes up towards its own +z; here that has to be -x */
  w.phys.ramp(p.x, p.z, sw, sx - lx, p.y, p.y + up, yaw - PI / 2);
  b.solid((sx + lx) / 2 - 1.2, 0, zm, sx - lx - 2.4, 0.6, sw);
  /* the two walls of the stairs go all the way up */
  face(b, X, s0, sx, s0, 0, top, [], { up: W2.up });
  face(b, cx, s1, X, s1, 0, top, [], { up: W2.up });
  /* and over the ceiling of the foyer they begin at the landing */
  face(b, 3.5, s0, X, s0, up - 0.02, top - up + 0.02, [], { up: W2.up });
  face(b, X, s1 + 0.2, 3.5, s1 + 0.2, up - 0.02, top - up + 0.02, [], { up: W2.up });
  /* the wall with the door of the booth in it */
  face(b, 3.505, s1 + 0.2, 3.505, s0, up - 0.02, top - up + 0.02, [[0.58, 0.86, 0, 2.06]], { up: W2.up, trim: T.trim, solid: false });
  b.use(plaster(), W2.up);
  b.quad([X + 0.1, up, s1], [X + 0.1, up, s1 + 0.2], [X + 0.1, top, s1 + 0.2], [X + 0.1, top, s1]);
  /* a dado that climbs with you, and a rail */
  for (const [z, s] of [
    [s0 + 0.012, 1],
    [s1 - 0.012, -1],
  ]) {
    b.use(paintM(), T.trim);
    b.tube(
      [
        [sx + 0.05, 0.98, z],
        [lx, up + 0.98, z],
        [3.52, up + 0.98, z],
      ],
      0.022,
      6,
    );
    b.use(board(), T.dado);
    const q = [
      [sx, 0, z],
      [lx, up, z],
      [lx, up + 0.96, z],
      [sx, 0.96, z],
    ];
    s > 0 ? b.quad(q[1], q[0], q[3], q[2]) : b.quad(q[0], q[1], q[2], q[3]);
  }
  b.use(wood(), '#7a4e2c');
  b.tube(
    [
      [sx - 0.1, 0.94, s1 - 0.09],
      [lx + 0.05, up + 0.9, s1 - 0.09],
      [lx - 0.3, up + 0.94, s1 - 0.09],
    ],
    0.026,
    8,
  );
  /* landing */
  b.use(mat('lino', { rough: 0.6 }), deep ? '#5a4038' : '#7a3f34');
  b.quad([3.5, up, s1 + 0.2], [lx, up, s1 + 0.2], [lx, up, s0], [3.5, up, s0]);
  b.solid((3.5 + lx) / 2, up - 0.24, zm + 0.1, lx - 3.5, 0.24, sw + 0.2);
  b.use(plaster(), W2.up);
  /* a lamp in a cage over the door of the booth, and the notice everybody has read once */
  const L1 = w.light(4.4, top - 0.5, zm, '#ffcf94', deep ? 1.6 : 6, 5, { tag: o.id + '.stairs' }),
    hb = halo('#ffcf94', 0.5, deep ? 0.25 : 0.6);
  hb.position.copy(b.world(4.4, top - 0.42, zm));
  L1.halo = hb;
  o.g.add(hb);
  b.use(iron(), '#3a3a3a');
  b.cyl(4.4, top - 0.36, zm, 0.05, 0.03, 0.36, 10);
  b.use(glow('#ffdca4', deep ? 0.8 : 3.4));
  b.sphere(4.4, top - 0.42, zm, 0.045, 0.06, 0.045);
  lamps.push(L1);
  b.push()
    .t(3.512, 0, -3.68)
    .ry(PI / 2);
  piece(b, 'booth', -0.05, up + 2.2, 0.02, 0.46);
  b.pop();
  /* lamps of the corridor: two small ones with pleated shades */
  for (const x of [6.35, 9.1]) {
    const l = w.light(x, 2.12, c0 + 0.32, '#ffd09a', deep ? 1.2 : 3.8, 3.6, { tag: o.id + '.corridor' });
    lamps.push(l);
    b.push().t(x, 2.06, c0);
    b.use(brass(), '#a8925c');
    b.bar(0, 0, 0, 0, 0.02, 0.12, 0.008, 6);
    b.use(mat('fabric', { rough: 1, side: THREE.DoubleSide, emissive: '#ffb870', ei: deep ? 0.25 : 0.9, key: 'cinpleat' + deep }), '#e8cf9a');
    b.lathe(
      0,
      0.0,
      0.13,
      [
        [0.09, 0],
        [0.055, 0.13],
      ],
      16,
    );
    b.pop();
  }
  if (deep) cloakroom(b);
  else programmes(b, cx, 9, deep);
  mark('programmes', 5.3, (c0 + c1) / 2, PI / 2);
  mark('corridor', 7.6, (c0 + c1) / 2, PI / 2);
  mark('turn', 10.3, -4.6, 0);
  mark('landing', 4.35, -3.8, -PI / 2, up);
}
/** below, the corridor has a longer job: thirty-six hooks with a brass number each. Thirty-five of the numbers have been handed out */
function cloakroom(b: Builder) {
  const { X, c0, c1 } = FO;
  for (let k = 0; k < 36; k++) {
    const left = k < 18,
      x = X + 0.36 + (k % 18) * 0.285;
    b.push()
      .t(x, 1.72, left ? c0 : c1)
      .ry(left ? 0 : PI);
    b.use(wood(), '#4f3a2a');
    if (k % 18 === 0) b.box((left ? 1 : -1) * 8.5 * 0.285, -0.06, 0.012, 18 * 0.285, 0.12, 0.024, { r: 0.006 });
    b.use(brass(), '#b8944c');
    b.tube(
      [
        [0, 0.02, 0.02],
        [0, 0.03, 0.06],
        [0, 0.0, 0.085],
        [0, -0.03, 0.075],
        [0, -0.03, 0.06],
      ],
      0.006,
      6,
    );
    b.tube(
      [
        [0, -0.045, 0.02],
        [0, -0.08, 0.055],
        [0, -0.07, 0.07],
      ],
      0.005,
      5,
    );
    b.use(iron(), '#7a7468');
    b.box(0, 0.085, 0.024, 0.05, 0.03, 0.004);
    if (k === 35) piece(b, 'n36', 0, -0.065, 0.082, 0.075);
    b.pop();
  }
}
