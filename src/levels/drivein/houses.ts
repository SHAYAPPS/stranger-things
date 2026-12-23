// Three small houses and the one man who works in all of them: the hut where you pay, the booth in the middle of the field, and the snack bar.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { halo } from '../../gfx/fx';
import { calendar, type Day } from '../../kit/current';
import * as N from '../../kit/int';
import { paint } from '../../kit/signs';
import type { World } from '../../core/world';
import { damp, lerp, PI, rng, smooth, TAU } from '../../core/util';
import { reelGeo } from '../cinema/booth';
import { heightsTex, summerAt, summersTex } from './art';
import { boardM, paintM, sign, steel, timber } from './field';
import { BAR, BOOTH, ground, HUT } from './plan';
const siding = () => mat('siding', { rough: 0.9 }),
  roof = () => mat('concrete', { rough: 1 }),
  cloth = () => mat('fabric', { rough: 1 }),
  flowers = () => mat('floral', { rough: 1, side: THREE.DoubleSide, key: 'diflowers' }),
  CREAM = '#cbbf9e',
  RED = '#7a2c24',
  TRIM = '#e2d8bc';
export interface Houses {
  booth: N.Door;
  bar: N.Door;
  /** floor of the booth and of the snack bar */
  y: { booth: number; bar: number; hut: number };
  /** the big switch in the booth: 0 down, 1 up */
  lever: { k: number; p: THREE.Vector3 };
  /** the bed sheet over his machine. When it is off it lies on the stool */
  sheet(on: boolean): void;
  /** the reels, 0 to 1 */
  turn: number;
  /** where the light leaves the lens */
  lens: THREE.Vector3;
}
/** a place inside the booth, or inside the snack bar, in the world */
export const inBooth = (x: number, y: number, z: number) => new THREE.Vector3(BOOTH.x + x, ground(BOOTH.x, BOOTH.z) + 0.06 + y, BOOTH.z + z),
  inBar = (x: number, y: number, z: number) => new THREE.Vector3(BAR.x + z, ground(BAR.x, BAR.z) + 0.06 + y, BAR.z - x);
/** a flat roof with an edge to it, sloping a little to the back, W by D */
const lid = (b: Builder, W: number, D: number, y: number, over = 0.32, fall = 0.05) => {
  b.push().t(0, y, 0).rx(-fall);
  b.use(roof(), '#6a675e').box(0, 0, 0, W + over * 2, 0.07, D + over * 2);
  b.use(paintM(), RED);
  for (const s of [1, -1]) {
    b.box(0, -0.05, s * (D / 2 + over), W + over * 2 + 0.04, 0.16, 0.035);
    b.box(s * (W / 2 + over), -0.05, 0, 0.035, 0.16, D + over * 2);
  }
  b.pop();
};
const slab = (b: Builder, W: number, D: number) => {
  b.use(mat('concrete'), '#a09a8c').box(0, -0.7, 0, W + 0.5, 0.69, D + 0.5);
  b.solid(0, -1.2, 0, W + 0.5, 1.2, D + 0.5);
};
/** four walls, walked round so that the inside is always on the left: back, left hand, front, right hand (as seen by somebody who stands inside and looks out of the front) */
const walls = (w: World, a: number, c: number, h: number, ops: N.Op[][], o: Parameters<typeof N.wall>[6]) => {
  N.wall(w, -a, -c, a, -c, h, { ...o, ops: ops[0] });
  N.wall(w, a, -c, a, c, h, { ...o, ops: ops[1] });
  N.wall(w, a, c, -a, c, h, { ...o, ops: ops[2] });
  N.wall(w, -a, c, -a, -c, h, { ...o, ops: ops[3] });
};
/** something flat pinned to a wall: `yaw` is the way it looks */
const pin = (b: Builder, n: string, x: number, y: number, z: number, yaw: number, wd: number, tilt = 0) => {
  b.push().t(x, y, z).ry(yaw).rz(tilt);
  sign(b, n, 0, 0, 0, wd);
  b.pop();
};
// ------------------------------------------------------------------ the hut
function hut(w: World, y: number) {
  const b = w.b,
    a = 0.95,
    H = 2.35;
  b.push().t(HUT.x, y, HUT.z);
  slab(b, 1.9, 1.9);
  /* the window is towards the lane, on the side of the driver: a car comes down with its left side to the hut */
  walls(
    w,
    a,
    a,
    H,
    [
      [],
      [{ u: 0.95, w: 0.7, y0: 1.05, y1: 1.85, k: 'arch' }],
      [{ u: 0.95, w: 0.9, y0: 1.05, y1: 1.85, k: 'arch' }],
      [{ u: 0.95, w: 1.05, y0: 1.0, y1: 1.9, k: 'arch' }],
    ],
    { in_: boardM(), out: siding(), ic: '#b8ad90', oc: CREAM, trim: TRIM, t: 0.12, base: null },
  );
  b.use(boardM(), '#8a7c66').box(0, -0.01, 0, 1.8, 0.03, 1.8);
  lid(b, 1.9, 1.9, H + 0.03, 0.26, 0.06);
  /* a shelf to put your three dollars on, and the flap over it */
  b.use(timber(), '#8f7f66').box(-1.0, 0.94, 0, 0.36, 0.05, 1.2);
  b.push().t(-1.03, 1.96, 0).rz(-0.42);
  b.use(boardM(), CREAM).box(-0.36, 0, 0, 0.74, 0.03, 1.16);
  b.pop();
  for (const s of [1, -1]) b.use(steel(), '#6c685c').bar(-1.0, 1.5, s * 0.5, -1.62, 1.68, s * 0.5, 0.01, 5);
  /* inside: a stool, a cigar box, a roll of tickets with nobody to tear them */
  b.push().t(0.2, 0.02, 0.1);
  b.use(timber(), '#7a5c3c').cyl(0, 0.6, 0, 0.17, 0.17, 0.04, 14);
  for (let i = 0; i < 4; i++) {
    const q = (i / 4) * TAU + 0.4;
    b.bar(Math.cos(q) * 0.18, 0, Math.sin(q) * 0.18, Math.cos(q) * 0.11, 0.6, Math.sin(q) * 0.11, 0.016, 5);
  }
  b.use(cloth(), '#7a3a34').cyl(0, 0.64, 0, 0.16, 0.15, 0.045, 14);
  b.pop();
  b.use(timber(), '#8f7f66').box(-0.7, 0.94, 0, 0.36, 0.04, 1.76);
  b.use(paintM(), '#b8863a').box(-0.7, 0.98, 0.42, 0.17, 0.06, 0.25, { r: 0.005 });
  b.use(paintM(), RED).box(-0.7, 1.041, 0.42, 0.13, 0.002, 0.2);
  b.push()
    .t(-0.72, 1.05, -0.38)
    .rx(PI / 2);
  b.use(paintM(), '#d8784a').cyl(0, -0.02, 0, 0.085, 0.085, 0.045, 20);
  b.use(paintM(), '#e8dcc0').cyl(0, -0.022, 0, 0.03, 0.03, 0.05, 12);
  b.pop();
  b.use(paintM(), '#d8784a').box(-0.82, 0.984, -0.42, 0.1, 0.003, 0.042);
  pin(b, 'hut', 0.02, 0.62, -1.02, PI, 1.1);
  pin(b, 'bell', -1.018, 1.24, -0.76, -PI / 2, 0.24, 0.02);
  /* and the doorbell. A lady sold it to him */
  b.use(steel(), '#b08d4a').box(-1.022, 1.0, -0.76, 0.014, 0.13, 0.075, { r: 0.005 });
  b.push()
    .t(-1.03, 1.065, -0.76)
    .rz(PI / 2);
  b.use(paintM(), '#efe8d6').cyl(0, 0, 0, 0.018, 0.016, 0.012, 14);
  b.pop();
  /* a lamp on a bracket, over the lane */
  b.use(steel(), '#5c6058').tube([[-0.98, 2.2, -0.9], [-1.3, 2.42, -1.0], [-1.55, 2.36, -1.06]], 0.018, 6); // prettier-ignore
  b.push().t(-1.55, 2.3, -1.06);
  b.use(mat(null, { rough: 0.4, side: THREE.DoubleSide, key: 'enamel' }), '#3f5a4a');
  b.lathe(0, 0, 0, [[0.2, -0.03], [0.17, 0.03], [0.05, 0.09], [0.02, 0.11]], 18); // prettier-ignore
  b.pop();
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 9), glow('#ffcb82', 6)),
    q = b.world(-1.55, 2.29, -1.06),
    h = halo('#ffcb82', 1.3, 0.5);
  m.position.copy(q);
  h.position.copy(q);
  w.scene.add(m, h);
  const l = w.light(-1.55, 2.12, -1.06, '#ffc67a', 15, 9, { tag: 'hut', mesh: m, halo: h, moths: true });
  l.on = false;
  b.pop();
}
// ------------------------------------------------------------------ the booth
/** his machine: smaller than the one in the Vista, and painted green by hand. The lens looks along +z at x 0 */
function machine(b: Builder, LY: number) {
  const green = '#5d7064',
    dark = '#33403a';
  b.use(paintM(), dark);
  b.box(0, 0, -0.1, 0.42, 0.09, 0.72, { r: 0.02 });
  b.use(paintM(), green);
  b.box(0, 0.09, -0.1, 0.26, 0.92, 0.36, { r: 0.03 });
  b.box(0, 1.0, -0.14, 0.34, 0.24, 1.0, { r: 0.03 });
  /* the lamp house, with a chimney */
  b.box(0, LY - 0.28, -0.42, 0.36, 0.54, 0.54, { r: 0.07 });
  b.use(paintM(), '#23221e').box(0.182, LY - 0.13, -0.42, 0.008, 0.2, 0.22, { r: 0.003 });
  /* the head, with the lens in it */
  b.use(paintM(), green).box(0, LY - 0.24, 0.06, 0.24, 0.5, 0.34, { r: 0.03 });
  b.use(steel(), '#a8a89c').box(0.121, LY - 0.17, 0.06, 0.01, 0.34, 0.22, { r: 0.004 });
  b.push()
    .t(0, LY, 0.22)
    .rx(PI / 2);
  b.use(steel(), '#b8b8ac').cyl(0, 0, 0, 0.05, 0.05, 0.2, 16);
  b.use(paintM(), '#1a1a18').cyl(0, 0.2, 0, 0.062, 0.066, 0.13, 16);
  b.use(mat(null, { rough: 0.05, metal: 0.3, env: 2, key: 'dilens' }), '#4a5a78').cyl(0, 0.3, 0, 0.05, 0.05, 0.006, 16);
  b.pop();
  /* two arms for two reels */
  b.use(paintM(), dark);
  b.bar(0.06, LY + 0.22, 0.02, 0.06, LY + 0.62, 0.02, 0.022, 7);
  b.bar(0.06, LY - 0.3, 0.08, 0.06, LY - 0.62, 0.1, 0.022, 7);
}
/** a bed sheet over all that, with the lens looking out from under it: people cover a parrot like this */
function dust(LY: number) {
  const b = new Builder(),
    r = rng(12),
    f = Array.from({ length: 5 }, () => r() * TAU);
  /* half its width and half its length at a height, and where its middle is */
  const S: [number, number, number, number][] = [
    [LY + 0.9, 0.012, 0.16, 0.02],
    [LY + 0.86, 0.05, 0.24, 0.02],
    [LY + 0.62, 0.075, 0.29, 0.02],
    [LY + 0.42, 0.13, 0.4, -0.12],
    [LY + 0.28, 0.2, 0.5, -0.2],
    [LY - 0.02, 0.225, 0.53, -0.21],
    [LY - 0.4, 0.27, 0.58, -0.2],
    [LY - 0.8, 0.31, 0.62, -0.2],
  ];
  b.use(flowers(), '#cfd2c4');
  b.surf(
    64,
    22,
    (u, v) => {
      const a = u * TAU,
        q = v * (S.length - 1),
        i = Math.min(S.length - 2, Math.floor(q)),
        k = q - i,
        [y0, w0, l0, z0] = S[i],
        [y1, w1, l1, z1] = S[i + 1],
        W = lerp(w0, w1, k),
        L = lerp(l0, l1, k),
        c = Math.cos(a),
        s = Math.sin(a),
        /* a box with soft corners */
        n = 1 / Math.pow(Math.pow(Math.abs(s), 3) + Math.pow(Math.abs(c), 3), 1 / 3),
        d = 0.1 * v * v * (Math.sin(a * 9 + f[0]) * 0.45 + Math.sin(a * 5 + f[1]) * 0.35 + Math.sin(a * 14 + f[2]) * 0.2);
      return [
        s * n * W * (1 + d * 1.6),
        lerp(y0, y1, k) + (v > 0.96 ? 0.03 * Math.sin(a * 3 + f[3]) : 0),
        lerp(z0, z1, k) + c * n * L * (1 + d * 0.7),
      ];
    },
    { us: 2.4, vs: 1.6 },
  );
  return b.merged();
}
function booth(w: World, y: number, day: Day, H: Partial<Houses>) {
  const b0 = w.b,
    { w: W, d: D, h } = BOOTH,
    a = W / 2,
    c = D / 2,
    LY = 1.53,
    PX = -0.55,
    DZ = 0.4;
  b0.push().t(BOOTH.x, y, BOOTH.z);
  slab(b0, W, D);
  walls(
    w,
    a,
    c,
    h,
    [
      [],
      [{ u: DZ + c, w: 0.86, y1: 2.04, k: 'door' }],
      [
        { u: a - PX, w: 0.4, y0: 1.34, y1: 1.76, k: 'arch' },
        { u: a - 0.38, w: 0.52, y0: 1.4, y1: 1.74, k: 'arch' },
      ],
      [],
    ],
    { in_: boardM(), out: siding(), ic: '#a9a78f', oc: CREAM, trim: TRIM, t: 0.14, base: null },
  );
  lid(b0, W, D, h + 0.04, 0.4, 0.045);
  b0.solid(0, h, 0, W, 0.2, D);
  pin(b0, 'door', a + 0.076, 1.5, DZ - 0.86, PI / 2, 0.52);
  /* on the roof: a horn, a stovepipe, and an aerial. A man whose sign says what his sign says has an aerial on his roof */
  const top = h + 0.12;
  b0.push().t(0.9, top, 1.5).rx(-0.12);
  b0.use(steel(), '#8a8d84').cyl(0, 0, 0, 0.03, 0.03, 0.34, 8);
  b0.push()
    .t(0, 0.42, -0.16)
    .rx(PI / 2);
  b0.use(mat(null, { rough: 0.5, side: THREE.DoubleSide, key: 'dihorn' }), '#8d8f86');
  b0.lathe(0, 0, 0, [[0.05, 0], [0.06, 0.18], [0.12, 0.38], [0.26, 0.56]], 20); // prettier-ignore
  b0.pop();
  b0.pop();
  b0.use(steel(), '#4d4a44').cyl(1.62, h - 0.2, -1.72, 0.065, 0.065, 1.35, 12);
  b0.use(steel(), '#4d4a44').cyl(1.62, h + 1.2, -1.72, 0.14, 0.02, 0.1, 12);
  b0.push().t(-1.5, top, -1.6).ry(0.6);
  b0.use(steel(), '#a3a59c').cyl(0, 0, 0, 0.018, 0.018, 1.7, 6);
  b0.bar(-0.62, 1.6, 0, 0.62, 1.66, 0, 0.011, 5);
  for (let i = 0; i < 7; i++) {
    const x = -0.56 + i * 0.187,
      l = 0.36 - i * 0.034;
    b0.bar(x, 1.6 + i * 0.01, -l, x, 1.6 + i * 0.01 + (i === 5 ? -0.05 : 0), l, 0.006, 4);
  }
  b0.pop();
  /* the door */
  const door = new N.Door(w, BOOTH.x + a, y, BOOTH.z + DZ, PI / 2, { w: 0.84, h: 2.02, col: RED, dir: -1 });
  H.booth = door;
  /* ---- inside */
  w.room(0, 0, 24, (b) => {
    w.b = b;
    b.use(boardM(), '#7d7462');
    b.quad([-a, 0.004, c], [a, 0.004, c], [a, 0.004, -c], [-a, 0.004, -c]);
    b.use(boardM(), '#8d8c7c');
    b.quad([-a, h, -c], [a, h, -c], [a, h, c], [-a, h, c]);
    /* thirty summers of cigarette, on the ceiling over one chair */
    b.push().t(PX, 0, 1.0);
    machine(b, LY);
    b.solid(0, 0, -0.1, 0.5, 2.2, 1.0, { nocam: true });
    b.pop();
    /* ---- the bench along the left wall */
    const bx = -1.82,
      BZ = -0.62,
      BL = 2.7;
    b.use(timber(), '#8c7756').box(bx, 0.8, BZ, 0.62, 0.05, BL);
    for (const z of [-BL / 2 + 0.05, BL / 2 - 0.05]) for (const x of [-0.26, 0.26]) b.box(bx + x, 0, BZ + z, 0.07, 0.8, 0.07);
    b.solid(bx, 0.75, BZ, 0.62, 0.12, BL, { nocam: true });
    b.solid(bx, 0, BZ + BL / 2 - 0.24, 0.62, 0.8, 0.5, { nocam: true });
    /* two rewinds and a splicer: he can mend a picture with his eyes shut, and has */
    for (const [z, f] of [
      [-0.95, 0.17],
      [0.05, 0.1],
    ]) {
      b.use(steel(), '#5a605a').box(bx + 0.02, 0.85, z, 0.12, 0.03, 0.12);
      b.bar(bx + 0.02, 0.85, z, bx + 0.02, 1.14, z, 0.016, 7);
      b.bar(bx + 0.06, 1.14, z, bx + 0.17, 1.14, z, 0.01, 6);
      b.bar(bx + 0.17, 1.14, z, bx + 0.17, 1.05, z + 0.03, 0.008, 5);
      const g = reelGeo(f);
      const P = g.attributes.position,
        C = g.attributes.color,
        M = new THREE.Matrix4().makeTranslation(bx - 0.02, 1.14, z),
        v = new THREE.Vector3();
      /* the reel comes as one finished piece: put its triangles into this one */
      b.use(steel(), '#ffffff');
      const n0: number[] = [];
      const Nn = g.attributes.normal;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(M);
        if (C) b.tint.setRGB(C.getX(i), C.getY(i), C.getZ(i));
        n0.push(b.v(v.x, v.y, v.z, Nn.getX(i), Nn.getY(i), Nn.getZ(i), 0, 0));
      }
      const ix = g.index!;
      for (let i = 0; i < ix.count; i += 3) b.tri(n0[ix.getX(i)], n0[ix.getX(i + 1)], n0[ix.getX(i + 2)]);
      g.dispose();
    }
    b.use(paintM(), '#4a5a50').box(bx + 0.04, 0.85, -0.45, 0.2, 0.035, 0.11, { r: 0.006 });
    b.use(steel(), '#b4b4a8').box(bx + 0.04, 0.885, -0.45, 0.05, 0.02, 0.12);
    b.push()
      .t(bx + 0.08, 0.9, -0.45)
      .rz(0.7);
    b.use(steel(), '#b4b4a8').box(0.07, 0, 0, 0.16, 0.012, 0.03);
    b.pop();
    b.use(paintM(), '#2a1a12').box(bx + 0.06, 0.851, -0.4, 0.036, 0.002, 0.9);
    /* cans, and pencils in a can that had coffee in it */
    const cr = rng(8);
    for (let i = 0; i < 4; i++) {
      b.use(steel(), ['#a8a69a', '#8f9088', '#b0a88c', '#9a9c94'][i]);
      b.cyl(bx + cr.r(-0.02, 0.02), 0.85 + i * 0.042, 0.46 + cr.r(-0.02, 0.02), 0.185, 0.185, 0.04, 26);
    }
    b.use(paintM(), '#8a2f26').cyl(bx - 0.18, 0.85, 0.22, 0.05, 0.05, 0.13, 14);
    for (let i = 0; i < 5; i++) {
      const q = i * 1.3;
      b.use(paintM(), ['#d8a83a', '#3f7a94', '#b8402e', '#d8a83a', '#4f8a58'][i]);
      b.bar(
        bx - 0.18 + Math.cos(q) * 0.02,
        0.87,
        0.22 + Math.sin(q) * 0.02,
        bx - 0.18 + Math.cos(q) * 0.05,
        1.05 + 0.01 * i,
        0.22 + Math.sin(q) * 0.05,
        0.004,
        5,
      );
    }
    /* nine inches of television, under a dish towel */
    b.push()
      .t(bx, 0.85, -1.62)
      .ry(PI / 2 - 0.25);
    b.use(paintM(), '#3a3530').box(0, 0, 0, 0.36, 0.28, 0.27, { r: 0.02 });
    b.use(mat(null, { rough: 0.12, env: 1.6, key: 'ditube' }), '#20282a').box(-0.05, 0.05, 0.134, 0.22, 0.18, 0.006, { r: 0.01 });
    b.use(steel(), '#b0a98e').box(0.12, 0.05, 0.135, 0.06, 0.18, 0.006);
    b.use(cloth(), '#d8d4c4');
    b.surf(
      16,
      14,
      (u, v) => {
        const x = lerp(-0.2, 0.2, u),
          t = lerp(-0.2, 0.42, v),
          q = 0.142;
        /* over the top, and down the front as far as the picture goes */
        return t < q
          ? [x, 0.286 + 0.004 * Math.sin(x * 40), t]
          : [x + 0.006 * Math.sin(t * 30), 0.286 - (t - q) + 0.012 * Math.sin(x * 9), q + 0.004 + 0.008 * Math.sin(x * 34) * (t - q) * 4];
      },
      { flip: true },
    );
    for (const s of [0.18, 0.3]) {
      b.use(cloth(), '#a83a34');
      b.surf(
        16,
        1,
        (u, v) => [
          lerp(-0.2, 0.2, u),
          0.286 - (s - 0.142) - v * 0.02 + 0.012 * Math.sin(lerp(-0.2, 0.2, u) * 9),
          0.148 + 0.008 * Math.sin(lerp(-0.2, 0.2, u) * 34) * (s - 0.142) * 4,
        ],
        { flip: true },
      );
    }
    b.pop();
    /* ---- on the wall over it: what has to be done, who has to do it, and when */
    const wx = -a + 0.074;
    pin(b, 'fix', wx, 1.62, -0.1, PI / 2, 0.34, -0.015);
    pin(b, 'sched', wx, 1.63, -0.62, PI / 2, 0.52, 0.01);
    const cal = paint('dical' + day, 360, 480, (g, p, q) => calendar(g, p, q, day, { 1: '', 24: 'lanterns', 26: 'T.?' }));
    b.push()
      .t(wx, 1.6, -1.15)
      .ry(PI / 2);
    b.use(mat(null, { map: cal, rough: 0.9, key: 'dical' + day }), '#ffffff').pic(0, 0, 0, 0.33, 0.44);
    b.pop();
    /* ---- and under it, where nobody over four feet has any business */
    const nz = -1.12;
    b.use(cloth(), '#5f6f86').box(bx - 0.02, 0.01, nz, 0.56, 0.07, 1.46, { r: 0.03 });
    b.use(mat('stripes', { rough: 1, key: 'distripes' }), '#c88a74').box(bx + 0.02, 0.075, nz + 0.2, 0.54, 0.045, 0.9, { r: 0.02 });
    b.use(cloth(), '#e8ddc4');
    b.push()
      .t(bx, 0.08, nz - 0.52)
      .rx(0.12);
    b.box(0, 0, 0, 0.42, 0.11, 0.28, { r: 0.05 });
    b.pop();
    /* a curtain on a wire, made out of the other half of the sheet */
    b.use(steel(), '#8a877a').bar(bx + 0.3, 0.77, BZ - BL / 2 + 0.05, bx + 0.3, 0.77, BZ + BL / 2 - 0.5, 0.004, 4);
    b.use(flowers(), '#cfd2c4');
    b.surf(
      40,
      5,
      (u, v) => {
        const z = lerp(-0.42, 0.24, u) - 0.05 * v * (1 - u);
        return [bx + 0.3 + 0.026 * Math.sin(u * 46) * (0.5 + 0.5 * v), lerp(0.77, 0.05, v), z];
      },
      { us: 1.1, vs: 0.8 },
    );
    for (const [i, [z, yy, t]] of (
      [
        [-1.62, 0.5, 0.05],
        [-1.38, 0.38, -0.04],
        [-1.12, 0.53, 0.02],
        [-0.86, 0.4, -0.06],
      ] as number[][]
    ).entries())
      pin(b, 'k' + (i + 1), wx, yy, z, PI / 2, 0.2, t);
    /* a shoebox, two thread spools and the inside of a roll of paper: another one, in case the big one breaks. And its audience */
    b.push()
      .t(bx + 0.06, 0.12, -0.6)
      .ry(PI + 0.12);
    b.use(mat('kraft'), '#ffffff').box(0, 0, 0, 0.12, 0.1, 0.2);
    b.push()
      .t(0, 0.05, 0.1)
      .rx(PI / 2);
    b.use(mat('kraft'), '#c8b89c').cyl(0, 0, 0, 0.022, 0.022, 0.08, 12);
    b.pop();
    for (const [yy, z] of [
      [0.13, 0.05],
      [0.13, -0.05],
    ]) {
      b.push()
        .t(0, yy, z)
        .rz(PI / 2);
      b.use(timber(), '#c89a5a').cyl(0, -0.02, 0, 0.026, 0.026, 0.006, 12).cyl(0, 0.014, 0, 0.026, 0.026, 0.006, 12);
      b.use(paintM(), z > 0 ? '#b8402e' : '#3f7a94').cyl(0, -0.014, 0, 0.018, 0.018, 0.03, 12);
      b.pop();
    }
    b.pop();
    b.use(paintM(), '#f2ecdc').box(bx, 0.16, -1.02 + 0.1, 0.13, 0.075, 0.006);
    b.use(timber(), '#8c7756').bar(bx - 0.05, 0.12, -0.918, bx - 0.05, 0.17, -0.918, 0.004, 4);
    b.use(timber(), '#8c7756').bar(bx + 0.05, 0.12, -0.918, bx + 0.05, 0.17, -0.918, 0.004, 4);
    const kr = rng(31);
    for (let i = 0; i < 9; i++) {
      const col = ['#b8402e', '#3f7a94', '#d0aa3a', '#4f8a58', '#e8e0cc'][Math.floor(kr() * 5)],
        x = bx - 0.07 + (i % 4) * 0.045 + (i > 3 && i < 8 ? 0.02 : 0),
        z = -0.85 + Math.floor(i / 4) * 0.06;
      b.use(paintM(), col).box(x, 0.121, z, 0.018, 0.009, 0.036, { r: 0.003 });
      b.box(x, 0.129, z + 0.003, 0.015, 0.008, 0.017, { r: 0.003 });
    }
    /* ---- right hand: the switch for everything, and the telephone */
    const rx = a - 0.074;
    b.use(steel(), '#6c746c').box(rx - 0.07, 1.2, -0.82, 0.14, 0.5, 0.36, { r: 0.012 });
    b.use(steel(), '#8a8f86').box(rx - 0.143, 1.23, -0.82, 0.006, 0.44, 0.3, { r: 0.004 });
    b.use(steel(), '#7a7f76').cyl(rx - 0.07, 1.7, -0.82, 0.022, 0.022, h - 1.7, 8);
    b.use(paintM(), RED).box(rx - 0.147, 1.6, -0.82, 0.003, 0.035, 0.2);
    N.wallphone(w, [rx, 1.42, -1.36, -PI / 2], '#2a2622');
    b.push()
      .t(rx, 0, DZ + 0.59)
      .ry(-PI / 2);
    b.use(mat(null, { map: heightsTex(), rough: 0.8, key: 'diheights' }), '#ffffff').pic(0, 1.02, 0.006, 0.125, 2);
    b.pop();
    /* ---- the corner with the stove, and the chair that belongs to it */
    b.use(steel(), '#3a3732').cyl(1.62, 0.16, -1.72, 0.2, 0.2, 0.56, 18);
    b.cyl(1.62, 0.72, -1.72, 0.2, 0.09, 0.08, 18);
    b.cyl(1.62, 0.72, -1.72, 0.06, 0.06, h - 0.72, 12);
    for (let i = 0; i < 3; i++)
      b.bar(
        1.62 + Math.cos(i * 2.1) * 0.17,
        0,
        -1.72 + Math.sin(i * 2.1) * 0.17,
        1.62 + Math.cos(i * 2.1) * 0.14,
        0.18,
        -1.72 + Math.sin(i * 2.1) * 0.14,
        0.014,
        5,
      );
    b.use(steel(), '#55504a').box(1.62 - 0.02, 0.32, -1.72 + 0.196, 0.18, 0.16, 0.02, { r: 0.006 });
    b.solid(1.62, 0, -1.72, 0.44, 1.4, 0.44, { nocam: true });
    b.use(mat('kraft'), '#c8b49a').box(1.08, 0, -1.94, 0.42, 0.26, 0.32);
    const lr = rng(5);
    for (let i = 0; i < 6; i++)
      b.use(mat('bark'), '#ffffff').bar(
        0.92 + lr() * 0.28,
        0.24 + lr() * 0.08,
        -2.06 + (i % 3) * 0.09,
        0.98 + lr() * 0.3,
        0.27 + lr() * 0.1,
        -2.04 + (i % 3) * 0.09,
        0.035,
        7,
      );
    N.chair(w, [0.42, 0, -1.6, 0.5], '#6a4a30', '#7a3a34');
    /* the stool at the second hole in the wall */
    b.push().t(0.52, 0, 1.52);
    b.use(steel(), '#5c625a');
    for (let i = 0; i < 4; i++) {
      const q = (i / 4) * TAU + PI / 4;
      b.bar(Math.cos(q) * 0.2, 0, Math.sin(q) * 0.2, Math.cos(q) * 0.13, 0.7, Math.sin(q) * 0.13, 0.013, 6);
    }
    b.use(cloth(), '#5a3a30').cyl(0, 0.69, 0, 0.18, 0.17, 0.07, 18);
    b.solid(0, 0, 0, 0.34, 0.76, 0.34, { nocam: true });
    b.pop();
    /* under the ports: a narrow shelf with an ash tray, a thermos, and binoculars. He knows every windshield in the county */
    b.use(timber(), '#8c7756').box(0.42, 1.12, c - 0.17, 0.95, 0.03, 0.2);
    b.use(steel(), '#9a9c92').cyl(0.12, 1.15, c - 0.17, 0.045, 0.045, 0.22, 14);
    b.use(paintM(), '#a8322a').cyl(0.12, 1.34, c - 0.17, 0.048, 0.044, 0.06, 14);
    b.use(paintM(), '#201e1b');
    for (const s of [1, -1]) {
      b.push()
        .t(0.62 + s * 0.035, 1.18, c - 0.2)
        .rx(PI / 2 - 0.08);
      b.cyl(0, -0.02, 0, 0.03, 0.022, 0.14, 12);
      b.pop();
    }
    b.box(0.62, 1.17, c - 0.2, 0.05, 0.02, 0.05);
    /* ---- his bulb. It has a string */
    N.lamp(w, [0.55, h, 0.1, 0], 'bare', { i: 13, r: 6.5, c: '#ffc684', on: false, tag: 'booth', drop: 0.42 });
    b.use(cloth(), '#d8d0b8').bar(0.58, h - 0.5, 0.12, 0.6, h - 1.0, 0.13, 0.003, 4);
  });
  w.b = b0;
  /* what moves: the lever, the sheet, the reels */
  const L = new THREE.Group(),
    q = new Builder();
  q.use(steel(), '#a8a89c').bar(0, 0, 0, 0, 0, 0.17, 0.011, 7);
  q.use(paintM(), '#a8322a').sphere(0, 0, 0.19, 0.026, 0.026, 0.026, 10, 8);
  q.use(steel(), '#8a8a80').box(0, -0.03, 0, 0.03, 0.06, 0.04, { r: 0.006 });
  q.build(L);
  L.traverse((o: any) => o.isMesh && (o.matrixAutoUpdate = true));
  L.position.copy(inBooth(a - 0.074 - 0.16, 1.46, -0.82));
  L.rotation.order = 'YXZ';
  L.rotation.y = -PI / 2;
  w.scene.add(L);
  const lever = { k: 0, p: inBooth(a - 0.36, 1.46, -0.82) };
  let lk = 0;
  const sh = new THREE.Mesh(dust(LY), flowers());
  sh.position.copy(inBooth(PX, 0, 1.0));
  sh.castShadow = sh.receiveShadow = true;
  w.scene.add(sh);
  /* folded, on the chair */
  const fb = new Builder();
  fb.use(flowers(), '#cfd2c4');
  for (let i = 0; i < 4; i++) fb.box(0.004 * i, i * 0.022, 0, 0.32 - i * 0.004, 0.02, 0.26, { r: 0.008 });
  const fold = new THREE.Mesh(fb.merged(), flowers());
  fold.position.copy(inBooth(0.42, 0.495, -1.6));
  fold.rotation.y = 0.5;
  fold.visible = false;
  w.scene.add(fold);
  const rm = mat(null, { rough: 0.5, side: THREE.DoubleSide, vc: true, key: 'cinreel' }),
    reels = [
      [LY + 0.62, 0.02, 0.19],
      [LY - 0.62, 0.1, 0.1],
    ].map(([yy, z, f]) => {
      const m = new THREE.Mesh(reelGeo(f), rm);
      m.position.copy(inBooth(PX + 0.11, yy, 1.0 + z));
      m.scale.setScalar(0.94);
      m.castShadow = true;
      m.visible = false;
      w.scene.add(m);
      return m;
    });
  /* the flue of the lamp house: under a sheet it would look like somebody with a hat on */
  const fu = new Builder();
  fu.use(steel(), '#8f9088').cyl(0, 0, 0, 0.055, 0.055, 0.6, 12);
  const flue = new THREE.Mesh(fu.merged(), steel());
  flue.position.copy(inBooth(PX, LY + 0.24, 0.58));
  flue.visible = false;
  w.scene.add(flue);
  H.lever = lever;
  H.lens = inBooth(PX, LY, 1.0 + 0.56);
  H.turn = 0;
  H.sheet = (on) => {
    sh.visible = on;
    fold.visible = !on;
    for (const r of [...reels, flue]) r.visible = !on;
  };
  let sp = 0;
  w.ups.push((dt) => {
    lk = damp(lk, lever.k, 9, dt);
    L.rotation.x = lerp(0.95, -0.95, lk);
    sp = damp(sp, H.turn || 0, 0.8, dt);
    if (sp > 0.001) reels.forEach((r, i) => (r.rotation.x += dt * sp * (i ? 5.4 : 3.6)));
  });
  b0.pop();
}
// ------------------------------------------------------------------ the snack bar
/** a chair with its legs in the air: the seat lies on a table top at y 0, the back hangs over the edge at -z */
const upChair = (b: Builder, col: string, r: ReturnType<typeof rng>) => {
  b.push()
    .ry(r.s() * 0.09)
    .t(r.s() * 0.02, 0, r.s() * 0.02);
  b.use(cloth(), col).box(0, 0, 0, 0.38, 0.045, 0.38, { r: 0.02 });
  b.box(0, -0.4, -0.215, 0.36, 0.2, 0.035, { r: 0.012 });
  b.use(steel(), '#a9aaa0');
  for (const s of [1, -1]) {
    b.tube(
      [
        [s * 0.17, -0.42, -0.22],
        [s * 0.17, 0.02, -0.19],
        [s * 0.19, 0.46, -0.2],
      ],
      0.011,
      5,
    );
    b.bar(s * 0.17, 0.04, 0.16, s * 0.19, 0.46, 0.2, 0.011, 5);
    b.use(paintM(), '#26231f');
    for (const z of [0.2, -0.2]) b.cyl(s * 0.19, 0.45, z, 0.014, 0.014, 0.02, 7);
    b.use(steel(), '#a9aaa0');
  }
  b.pop();
};
function bar(w: World, y: number, H: Partial<Houses>) {
  const b0 = w.b,
    { w: W, d: D, h } = BAR,
    a = W / 2,
    c = D / 2;
  b0.push().t(BAR.x, y, BAR.z).ry(BAR.yaw);
  slab(b0, W, D + 1.6);
  const win = (u: number): N.Op => ({ u, w: 1.72, y0: 0.95, y1: 2.3, k: 'win' });
  walls(
    w,
    a,
    c,
    h,
    [
      [{ u: 9.4, w: 0.9, y0: 1.7, y1: 2.2, k: 'win' }],
      [],
      [win(1.35), win(3.35), { u: a, w: 0.98, y1: 2.08, k: 'door' }, win(8.05), win(10.05)],
      [{ u: 1.5, w: 0.84, y1: 2.04, k: 'door' }],
    ],
    { in_: boardM(), out: siding(), ic: '#c4bd9c', oc: CREAM, trim: TRIM, t: 0.15, base: null },
  );
  lid(b0, W, D, h + 0.05, 0.55, 0.05);
  /* what it is, in letters that can be read from row F by somebody who is hungry */
  b0.use(timber(), '#75695a');
  for (const s of [1, -1]) b0.bar(s * 2.1, h + 0.06, c - 0.1, s * 2.1, h + 0.7, c + 0.02, 0.035, 5);
  b0.push()
    .t(0, h + 0.62, c + 0.08)
    .rx(-0.04);
  b0.use(paintM(), '#efe4c4').box(0, -0.42, -0.03, 5.2, 0.84, 0.05);
  sign(b0, 'eat', 0, 0, 0.0, 5.1);
  b0.pop();
  /* the back door has been painted shut */
  b0.push()
    .t(-a - 0.02, 0, c - 1.5)
    .ry(-PI / 2);
  b0.use(boardM(), RED).box(0, 0, 0, 0.82, 2.02, 0.05);
  b0.pop();
  b0.solid(-a, 0, c - 1.5, 0.1, 2.1, 0.9);
  /* a long bench in front, and a tin for the ends of things */
  b0.use(timber(), '#8a7b64');
  for (const x of [2.3, 4.0]) b0.box(x, 0, c + 0.42, 0.08, 0.42, 0.34);
  b0.box(3.15, 0.42, c + 0.42, 2.2, 0.05, 0.38, { r: 0.01 });
  b0.solid(3.15, 0, c + 0.42, 2.2, 0.46, 0.4, { nocam: true });
  b0.use(steel(), '#77796f').cyl(-1.3, 0, c + 0.4, 0.2, 0.22, 0.62, 16, { cap: false });
  b0.solid(-1.3, 0, c + 0.4, 0.4, 0.62, 0.4, { nocam: true });
  /* the lamp over the door */
  b0.use(steel(), '#5c6058').tube([[0, 2.5, c + 0.06], [0, 2.66, c + 0.3], [0, 2.58, c + 0.5]], 0.016, 6); // prettier-ignore
  b0.use(mat(null, { rough: 0.4, side: THREE.DoubleSide, key: 'enamel' }), '#3f5a4a');
  b0.lathe(0, 2.5, c + 0.5, [[0.2, -0.03], [0.17, 0.03], [0.05, 0.09], [0.02, 0.11]], 18); // prettier-ignore
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 9), glow('#ffcb82', 6)),
    p = b0.world(0, 2.48, c + 0.5),
    hl = halo('#ffcb82', 1.3, 0.5);
  m.position.copy(p);
  hl.position.copy(p);
  w.scene.add(m, hl);
  const l = w.light(0, 2.32, c + 0.5, '#ffc67a', 15, 9, { tag: 'bar', mesh: m, halo: hl, moths: true });
  l.on = false;
  H.bar = new N.Door(w, BAR.x + c, y, BAR.z, PI / 2, { w: 0.94, h: 2.04, col: RED, glass: true, dir: -1 });
  /* ---- inside */
  w.room(0, 0, 34, (b) => {
    w.b = b;
    b.use(mat('lino'), '#a8a08a');
    b.quad([-a, 0.004, c], [a, 0.004, c], [a, 0.004, -c], [-a, 0.004, -c]);
    b.use(boardM(), '#a8a48e');
    b.quad([-a, h, -c], [a, h, -c], [a, h, c], [-a, h, c]);
    /* the counter. A board in it lifts */
    const cz = -1.5,
      cl = 6.4,
      cx = -1.0;
    b.use(boardM(), '#8f3a30').box(cx, 0, cz, cl, 0.94, 0.5);
    b.use(steel(), '#a8aaa2').box(cx, 0.94, cz + 0.02, cl + 0.1, 0.045, 0.62, { r: 0.012 });
    b.use(steel(), '#8c8e86').box(cx, 0.06, cz + 0.262, cl, 0.1, 0.012);
    b.solid(cx, 0, cz, cl, 0.98, 0.6, { nocam: true });
    /* ---- on it, from the left: the glass box where hot dogs go round, straws, the clean square, a till */
    b.push().t(-3.5, 0.985, cz);
    b.use(steel(), '#9a9c92').box(0, 0, 0, 0.62, 0.12, 0.4, { r: 0.01 });
    for (let i = 0; i < 7; i++) b.use(steel(), '#b8b8ac').bar(-0.27, 0.15, -0.15 + i * 0.05, 0.27, 0.15, -0.15 + i * 0.05, 0.016, 8);
    b.use(steel(), '#9a9c92').box(0, 0.4, 0, 0.62, 0.03, 0.4, { r: 0.01 });
    for (const x of [-0.295, 0.295]) for (const z of [-0.185, 0.185]) b.bar(x, 0.12, z, x, 0.41, z, 0.008, 4);
    /* one was left behind in September. Nobody has had the courage */
    b.use(paintM(), '#4a2a20').push();
    b.t(0.1, 0.182, -0.025).rz(PI / 2);
    b.cyl(0, -0.07, 0, 0.012, 0.012, 0.14, 9);
    b.pop();
    b.pop();
    b.use(steel(), '#b8b8ac').cyl(-2.72, 0.985, cz, 0.045, 0.045, 0.17, 14);
    for (let i = 0; i < 9; i++)
      b.use(paintM(), i % 2 ? '#e8e0d0' : '#c84a3c').bar(
        -2.72 + Math.cos(i) * 0.02,
        1.0,
        cz + Math.sin(i) * 0.02,
        -2.72 + Math.cos(i) * 0.04,
        1.21,
        cz + Math.sin(i) * 0.04,
        0.003,
        4,
      );
    /* where the popcorn machine stood: thirty years of butter, and in the middle of it a clean square */
    b.use(mat(null, { rough: 0.9, decal: true, transparent: true, opacity: 0.4, key: 'dibutter' }), '#5a4a28');
    for (const [x0, x1, z0, z1] of [
      [-1.75, -1.42, -0.27, 0.27],
      [-0.78, -0.45, -0.27, 0.27],
      [-1.42, -0.78, -0.27, -0.24],
      [-1.42, -0.78, 0.24, 0.29],
    ])
      b.quad([x0, 0.987, cz + z1], [x1, 0.987, cz + z1], [x1, 0.987, cz + z0], [x0, 0.987, cz + z0]);
    b.push()
      .t(-1.1, 1.06, cz + 0.05)
      .rx(-0.32);
    sign(b, 'loan', 0, 0, 0, 0.25);
    b.use(paintM(), '#efe4c0').box(0, -0.075, -0.004, 0.25, 0.15, 0.004);
    b.pop();
    b.push().t(0.55, 0.985, cz).ry(0.06);
    b.use(paintM(), '#6a6f64').box(0, 0, -0.04, 0.4, 0.13, 0.4, { r: 0.015 });
    b.push().t(0, 0.13, -0.08).rx(-0.36);
    b.box(0, 0, 0, 0.38, 0.2, 0.2, { r: 0.02 });
    b.use(paintM(), '#e8e0cc');
    for (let i = 0; i < 16; i++) b.cyl(-0.13 + (i % 4) * 0.066, 0.04 + Math.floor(i / 4) * 0.044, 0.102, 0.012, 0.012, 0.012, 8);
    b.pop();
    b.use(steel(), '#b8b8ac').box(0, 0.32, -0.12, 0.34, 0.11, 0.1, { r: 0.012 });
    b.pop();
    pin(b, 'menu2', 1.35, 1.075, cz + 0.16, 0, 0.5);
    b.use(paintM(), '#efe4c4').box(1.35, 0.985, cz + 0.15, 0.5, 0.15, 0.006);
    /* ---- behind it */
    b.use(boardM(), '#9a9078').box(-1.6, 0, -c + 0.34, 5.6, 0.9, 0.5);
    b.use(steel(), '#a0a298').box(-1.6, 0.9, -c + 0.34, 5.7, 0.035, 0.54, { r: 0.01 });
    b.solid(-1.6, 0, -c + 0.34, 5.6, 0.95, 0.56, { nocam: true });
    b.push().t(-3.2, 0.935, -c + 0.34);
    b.use(steel(), '#b4b4a8').cyl(0, 0, 0, 0.15, 0.15, 0.5, 20);
    b.cyl(0, 0.5, 0, 0.15, 0.04, 0.09, 20);
    b.use(paintM(), '#1f1d1a').cyl(0, 0.59, 0, 0.02, 0.02, 0.03, 8);
    b.use(steel(), '#8a8a80').bar(0, 0.08, 0.14, 0, 0.08, 0.21, 0.014, 7);
    b.pop();
    const u = rng(77);
    for (let i = 0; i < 6; i++) {
      const n = 4 + Math.floor(u() * 9);
      b.use(paintM(), i % 2 ? '#e8dcc0' : '#d87a5a').cyl(-2.6 + i * 0.13, 0.935, -c + 0.3 + u.r(-0.03, 0.03), 0.034, 0.046, 0.05 + n * 0.018, 12);
    }
    b.use(mat('kraft'), '#ffffff').box(-1.2, 0.935, -c + 0.32, 0.4, 0.26, 0.32);
    b.box(-0.72, 0.935, -c + 0.3, 0.34, 0.2, 0.3);
    /* a cake dome with no cake under it */
    b.use(paintM(), '#d8d0b8').cyl(0.2, 0.935, -c + 0.32, 0.15, 0.17, 0.03, 20);
    b.use(mat(null, { rough: 0.04, metal: 0.2, transparent: true, opacity: 0.22, env: 2.2, key: 'iglass' }), '#b8ccd0').cyl(
      0.2,
      0.965,
      -c + 0.32,
      0.14,
      0.12,
      0.16,
      20,
    );
    b.push().t(-1.7, 2.02, -c + 0.085);
    b.use(timber(), '#6a5a44').box(0, -0.72, -0.012, 1.86, 1.44, 0.02);
    sign(b, 'menu', 0, 0, 0.0, 1.8);
    b.pop();
    b.use(timber(), '#8a7a5c').box(0.55, 1.62, -c + 0.2, 1.5, 0.03, 0.24);
    for (let i = 0; i < 8; i++)
      b.use(paintM(), ['#d8cfb4', '#c89a4a', '#b8402e', '#8fa098'][i % 4]).cyl(
        -0.05 + i * 0.17,
        1.65,
        -c + 0.2,
        0.05,
        0.05,
        0.15 + 0.03 * (i % 3),
        12,
      );
    /* aprons: one large, two small. The smallest has been outgrown since 1967 */
    b.use(timber(), '#6a5a44').box(2.62, 1.86, -c + 0.09, 1.1, 0.07, 0.02);
    for (const [i, [x, n, s]] of (
      [
        [2.28, 'ap1', 1],
        [2.68, 'ap2', 0.8],
        [2.99, 'ap2', 0.48],
      ] as [number, string, number][]
    ).entries()) {
      b.use(steel(), '#a8a69a').bar(x, 1.88, -c + 0.1, x, 1.86, -c + 0.15, 0.006, 4);
      b.use(cloth(), i === 1 ? '#cfd4d0' : '#d8d0bc');
      b.surf(14, 6, (p_, v) => {
        const ww = lerp(0.05, 0.19, smooth(0, 0.42, v)) * s;
        return [x + (p_ - 0.5) * 2 * ww, 1.86 - v * 0.92 * s, -c + 0.115 + 0.02 * s * Math.sin(p_ * 15 + i) * v];
      }, {}); // prettier-ignore
      sign(b, n, x, 1.86 - 0.36 * s, -c + 0.142, 0.17 * s);
    }
    /* ---- four tables, and sixteen chairs with their legs in the air */
    const cr = rng(16),
      col = ['#8f3a30', '#4f7f78', '#c49a4c', '#8f3a30'];
    for (const [i, [x, z, r]] of (
      [
        [-4.35, 1.75, 0.05],
        [-2.05, 1.55, -0.04],
        [2.15, 1.5, 0.03],
        [4.3, 1.8, -0.06],
      ] as number[][]
    ).entries()) {
      b.push().t(x, 0, z).ry(r);
      b.use(steel(), '#8d8f86').cyl(0, 0, 0, 0.26, 0.2, 0.03, 18);
      b.cyl(0, 0.03, 0, 0.035, 0.035, 0.68, 10);
      b.use(mat(null, { rough: 0.35, key: 'formica' }), '#d0c6a6').box(0, 0.71, 0, 0.92, 0.035, 0.92, { r: 0.014 });
      b.use(steel(), '#a9aaa0').box(0, 0.705, 0, 0.94, 0.026, 0.94);
      b.solid(0, 0, 0, 0.98, 1.2, 0.98, { nocam: true });
      for (let k = 0; k < 4; k++) {
        /* somebody has taken one down, and sat on it, by the last table */
        if (i === 3 && k === 1) continue;
        b.push()
          .ry((k * PI) / 2)
          .t(k % 2 ? 0.21 : -0.21, 0.745, -0.245);
        upChair(b, col[i], cr);
        b.pop();
      }
      b.pop();
    }
    b.push().t(4.05, 0, 0.72).ry(0.5);
    b.use(cloth(), col[3]).box(0, 0.44, 0, 0.38, 0.045, 0.38, { r: 0.02 });
    b.box(0, 0.7, -0.215, 0.36, 0.2, 0.035, { r: 0.012 });
    b.use(steel(), '#a9aaa0');
    for (const s of [1, -1]) {
      b.tube([[s * 0.19, 0, -0.2], [s * 0.17, 0.46, -0.19], [s * 0.17, 0.9, -0.22]], 0.011, 5); // prettier-ignore
      b.bar(s * 0.19, 0, 0.2, s * 0.17, 0.44, 0.16, 0.011, 5);
    }
    b.solid(0, 0, 0, 0.4, 0.9, 0.42, { nocam: true });
    b.pop();
    /* ---- on the right-hand wall: every employee this place ever had */
    const fx = -a + 0.076;
    b.push()
      .t(fx, 0, -0.55)
      .ry(PI / 2);
    pin(b, 'summer', 0, 2.42, 0.004, 0, 0.95);
    const fr = rng(62);
    for (let i = 0; i < 25; i++) {
      const X = (i % 5) - 2,
        Y = Math.floor(i / 5);
      b.push()
        .t(X * 0.3, 2.13 - Y * 0.34, 0)
        .rz(fr.s() * (i === 13 ? 0.12 : 0.012));
      b.use(timber(), i === 24 ? '#8a6a44' : '#4a382a').box(0, -0.155, 0.006, 0.215, 0.31, 0.014, { r: 0.003 });
      b.use(mat(null, { map: summersTex(), rough: 0.5, key: 'disummers' }), '#ffffff');
      b.pic(0, 0, 0.0145, 0.186, 0.276, ...summerAt(i));
      b.pop();
    }
    b.pop();
    /* lost and found: he asks you what it is, and then he says no */
    b.push()
      .t(5.2, 0, -0.2)
      .ry(-PI / 2);
    b.use(mat('kraft'), '#d8c8b0');
    b.box(0, 0, -0.02, 0.62, 0.02, 0.42);
    for (const s of [1, -1]) {
      b.box(s * 0.31, 0, -0.02, 0.012, 0.34, 0.42);
      b.box(0, 0, -0.02 + s * 0.21, 0.62, 0.34, 0.012);
    }
    pin(b, 'lost', 0, 0.2, 0.2, 0, 0.3, 0.03);
    b.use(steel(), '#a8a99e').push();
    b.t(-0.12, 0.26, -0.06).rx(1.1).rz(0.2);
    b.lathe(0, 0, 0, [[0.001, 0.05], [0.1, 0.045], [0.17, 0.02], [0.19, 0]], 22); // prettier-ignore
    b.pop();
    b.use(cloth(), '#5a7a9a').sphere(0.14, 0.24, -0.02, 0.13, 0.09, 0.1, 12, 8);
    b.use(paintM(), '#6a3a20').push();
    b.t(0.06, 0.3, 0.1).ry(0.7).rz(0.5);
    b.box(0, 0, 0, 0.09, 0.07, 0.26, { r: 0.03 });
    b.pop();
    b.use(paintM(), '#e8c8a8').sphere(0.2, 0.36, -0.12, 0.045, 0.05, 0.045, 10, 8);
    b.solid(0, 0, 0, 0.64, 0.36, 0.44, { nocam: true });
    b.pop();
    /* a box of speakers that people drove off with, and what he does about it on winter evenings */
    b.push().t(5.25, 0, -2.35);
    b.use(timber(), '#8c7756').box(0, 0.76, 0, 0.72, 0.04, 1.4);
    for (const z of [0.62, -0.62]) for (const x of [0.3, -0.3]) b.box(x, 0, z, 0.06, 0.76, 0.06);
    for (const [x, yy, z, ry, rz] of [
      [0.05, 0.8, -0.4, 0.3, 0],
      [-0.1, 0.8, -0.12, -0.5, 0],
      [0.12, 0.8, 0.12, 1.2, 0],
      [0.0, 0.87, 0.3, 0.2, 1.57],
    ]) {
      b.push().t(x, yy, z).ry(ry).rz(rz);
      b.use(steel(), '#a9a598').box(0, 0, 0, 0.17, 0.075, 0.2, { r: 0.022 });
      b.use(steel(), '#1b1b19').cyl(0, 0.075, 0, 0.066, 0.066, 0.003, 16);
      b.pop();
    }
    b.use(steel(), '#23211e').tube(
      Array.from({ length: 30 }, (_, i) => [0.1 + Math.cos(i * 0.5) * 0.12, 0.81 + (i % 13) * 0.002, 0.48 + Math.sin(i * 0.5) * 0.11]),
      0.007,
      5,
    );
    b.solid(0, 0, 0, 0.72, 0.8, 1.4, { nocam: true });
    b.pop();
    /* ---- light, when there is any */
    N.tube(w, -2.2, h - 0.02, 0.4, 0, { L: 1.5, i: 17, r: 9, c: '#e4ead4', tag: 'bar', on: false });
    N.tube(w, 2.4, h - 0.02, 0.4, 0, { L: 1.5, i: 17, r: 9, c: '#e4ead4', tag: 'bar', on: false });
  });
  w.b = b0;
  b0.pop();
}
export function houses(w: World, day: Day): Houses {
  const y = { booth: ground(BOOTH.x, BOOTH.z) + 0.06, bar: ground(BAR.x, BAR.z) + 0.06, hut: ground(HUT.x, HUT.z) + 0.06 },
    H: Partial<Houses> = { y };
  hut(w, y.hut);
  booth(w, y.booth, day, H);
  bar(w, y.bar, H);
  return H as Houses;
}
