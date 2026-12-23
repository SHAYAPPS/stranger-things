// What stands on the kitchen table. All plates together are one thing: put one more down, and it is built again.
//
//     const T = w.obj.plates as Plates;
//     T.clear(); T.lay(0, 'supper'); T.lay(3); T.lay(3, null);      // three plates, and the fourth goes back
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { PI, V } from '../../core/util';
import { blk, ch, fab, gloss, linen, pt, shade } from '../../kit/base';
import * as N from '../../kit/int';
import type { Sheet } from '../../kit/paper';
import type { World } from '../../core/world';
/** what is in front of somebody. When the four plates are gone there are the lid of the pasty tin, a pie tin, a saucer and the frying pan */
export type Served = 'plate' | 'supper' | 'half' | 'toast' | 'kept' | 'lid' | 'tin' | 'saucer' | 'pan';
export const TOP = 0.757;
/** seats: 0 to 3 are chairs A to D, 4 is the end by the stove, 5 the end by the back door */
export const SEATS: [number, number, number][] = [
  [-3.6, -1.76, 0],
  [-2.75, -1.76, 0],
  [-3.58, -2.26, PI],
  [-2.72, -2.26, PI],
  [-3.79, -2.02, -PI / 2],
  [-2.5, -2.0, PI / 2],
];
const COL = ['#efe8d6', '#efe8d6', '#c9d8d4', '#e8c8a0'],
  /* whatever they own beyond four came from the Heron, and has its red line */ FIFTH = ['#f6f4ec', '#b03a2c'];
/** a pasty, and half of one with the inside showing */
export const pasty = (b: Builder, x: number, y: number, z: number, yaw = 0, half = false) => {
  b.push().t(x, y, z).ry(yaw);
  b.use(fab(), '#c88a45');
  const L = 0.088;
  b.surf(
    12,
    8,
    (u, v) => {
      const a = v * PI,
        q = half ? u * 0.5 : u,
        e = Math.pow(Math.sin(Math.max(0.0001, q) * PI), 0.55);
      return [(q - 0.5) * 2 * L, Math.sin(a) * 0.043 * e, Math.cos(a) * 0.05 * e + 0.004];
    },
    { us: 0.3, vs: 0.2, shade: (_, v) => 0.82 + 0.3 * Math.sin(v * PI) },
  );
  /* the crimped edge, which is what you hold it by */
  b.use(fab(), '#a8682c');
  for (let i = 0; i < (half ? 5 : 9); i++) {
    const q = (i + 0.7) / 9.4,
      e = Math.pow(Math.sin(q * PI), 0.55);
    b.sphere((q - 0.5) * 2 * L, 0.012, 0.05 * e + 0.007, 0.0105, 0.009, 0.009, 6, 4);
  }
  if (half) {
    b.use(pt(), '#e0c08a');
    b.sphere(0, 0.018, 0.002, 0.006, 0.02, 0.036, 8, 6);
    b.use(pt(), '#c8642f');
    for (const [y0, z0] of [
      [0.022, 0.012],
      [0.014, -0.014],
      [0.03, -0.004],
    ])
      b.box(0.005, y0, z0, 0.006, 0.008, 0.009);
  }
  b.pop();
};
export class Plates {
  seat: (Served | null)[] = [null, null, null, null, null, null];
  /** how many plates there are in this house. When they are gone `lay` takes something else */
  own = 4;
  /** in the rack beside the sink: they come out of it as they are laid. `null`: do not show any */
  rack = V(-3.86, 0.904, -3.92);
  private g = new THREE.Group();
  constructor(
    readonly w: World,
    private S: Sheet,
    private extra: (b: Builder) => void = () => {},
  ) {
    w.scene.add(this.g);
  }
  /** where the plate of seat i goes */
  at = (i: number) => V(SEATS[i][0], TOP, SEATS[i][1]);
  /** puts something down in front of seat i, or takes it away again (`null`). Without a kind it is a plate, or what is left of the household when they have run out */
  lay(i: number, k?: Served | null) {
    if (k === undefined) {
      const odd: Served[] = ['lid', 'tin', 'saucer', 'pan'];
      k = this.left > 0 ? 'plate' : odd.find((q) => !this.seat.includes(q)) || 'pan';
    }
    this.seat[i] = k;
    this.show();
    return this.at(i);
  }
  /** real plates that are not on the table */
  get left() {
    return this.own - this.seat.filter((s) => s && !['lid', 'tin', 'saucer', 'pan'].includes(s)).length;
  }
  clear() {
    this.seat.fill(null);
    this.show();
  }
  show() {
    for (const c of [...this.g.children]) {
      (c as THREE.Mesh).geometry?.dispose();
      this.g.remove(c);
    }
    const b = new Builder();
    b.cast = false;
    this.seat.forEach((k, i) => k && this.serve(b, k, i));
    N.dishrack(b, this.rack.x, this.rack.y, this.rack.z, 0, Math.max(0, this.left), COL);
    this.extra(b);
    b.build(this.g);
  }
  private serve(b: Builder, k: Served, i: number) {
    const [x, z, a] = SEATS[i],
      y = TOP;
    b.push().t(x, y, z).ry(a);
    if (k === 'lid') {
      b.use(gloss(), '#b8402c');
      b.box(0, 0, 0, 0.27, 0.016, 0.2, { r: 0.007 });
      b.use(pt(), '#e8d8a8');
      b.box(0, 0.0155, 0, 0.21, 0.002, 0.14);
    } else if (k === 'tin') {
      b.use(ch(), '#a8a69c');
      b.lathe(
        0,
        0,
        0,
        [
          [0.092, 0],
          [0.12, 0.03],
          [0.128, 0.034],
          [0.118, 0.032],
          [0.09, 0.004],
          [0.001, 0.004],
        ],
        20,
      );
    } else if (k === 'saucer') {
      b.push().s(0.62, 0.62, 0.62);
      N.plate(b, 0, 0, 0, '#c9d8d4');
      b.pop();
    } else if (k === 'pan') {
      b.use(blk(), '#1f1d1a');
      b.lathe(
        0,
        0,
        0,
        [
          [0.001, 0],
          [0.104, 0],
          [0.129, 0.045],
          [0.125, 0.045],
          [0.1, 0.007],
          [0.001, 0.007],
        ],
        20,
      );
      b.box(0.2, 0.03, 0, 0.16, 0.012, 0.024, { r: 0.005 });
    } else if (this.own > 4 && i > 3) N.plate(b, 0, 0, 0, ...FIFTH);
    else N.plate(b, 0, 0, 0, COL[i % 4]);
    if (k === 'supper') pasty(b, 0.005, 0.012, 0.004, 0.35 + i);
    if (k === 'half') pasty(b, 0.01, 0.012, 0.0, 0.8 + i, true);
    if (k === 'toast') {
      for (const [dx, dz, r, e] of [
        [-0.02, 0.01, 0.3, 0],
        [0.03, -0.012, -0.5, 1],
      ]) {
        b.push()
          .t(dx, 0.012 + e * 0.014, dz)
          .ry(r);
        b.use(fab(), '#a86a34');
        b.box(0, 0, 0, 0.1, 0.013, 0.094, { r: 0.004 });
        b.use(fab(), '#e0b46c');
        b.box(0, 0.0115, 0, 0.084, 0.003, 0.078, { r: 0.001 });
        b.pop();
      }
    }
    if (k === 'kept') {
      /* supper for somebody who is late, under a second plate */
      b.push().t(0, 0.066, 0).rx(PI);
      b.use(gloss(), COL[3]);
      b.lathe(
        0,
        0,
        0,
        [
          [0.001, 0],
          [0.07, 0.001],
          [0.124, 0.042],
          [0.12, 0.04],
          [0.075, 0.007],
          [0.001, 0.006],
        ],
        22,
      );
      b.pop();
      this.S.lie(b, 'kept', 0.01, 0.0675, 0.0, 0.1, PI + 0.12); // to be read by whoever comes in from the hall
    }
    b.pop();
  }
}
/** the oilcloth, or on Saturday the blue tablecloth that is the lake */
export function tablecloth(b: Builder, x: number, z: number, blue: boolean) {
  if (!blue) {
    b.use(mat(null, { rough: 0.35, key: 'formica' }), '#8a9a86');
    b.box(x, 0.75, z, 1.3, 0.004, 0.75);
    return;
  }
  b.use(linen(), '#3f6f8a');
  /* the outer three rows of cells hang over the edge, so that the fold runs exactly along it and no corner of the table looks through */
  const NU = 24,
    NV = 18,
    along = (u: number, n: number, half: number, drop: number): [at: number, over: number] => {
      const e = 3 / n,
        s = u < 0.5 ? -1 : 1,
        o = Math.max(0, (e - Math.min(u, 1 - u)) / e);
      return o > 0 ? [s * (half + 0.01 * Math.min(1, o * 4)), o * drop] : [((u - 0.5) / (0.5 - e)) * half, 0];
    },
    f = (u: number, v: number) => {
      const [px, ex] = along(u, NU, 0.762, 0.2),
        [pz, ez] = along(v, NV, 0.472, 0.2),
        e = Math.max(ex, ez) + 0.35 * Math.min(ex, ez);
      return [
        x + px + Math.sign(px) * ex * (0.06 + 0.07 * Math.sin(v * 31)),
        0.7545 - e,
        z + pz + Math.sign(pz) * ez * (0.06 + 0.07 * Math.sin(u * 43)),
      ];
    };
  b.surf(NU, NV, f, { flip: false, us: 1.6, vs: 1 });
  b.col(shade('#3f6f8a', 1.7));
  /* a woven border */
  for (const [u0, v0, u1, v1] of [
    [0.16, 0.21, 0.84, 0.222],
    [0.16, 0.778, 0.84, 0.79],
    [0.16, 0.222, 0.168, 0.778],
    [0.832, 0.222, 0.84, 0.778],
  ])
    b.surf(8, 1, (u, v) => {
      const p = f(u0 + (u1 - u0) * u, v0 + (v1 - v0) * v);
      return [p[0], p[1] + 0.0012, p[2]];
    });
}
