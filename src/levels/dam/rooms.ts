// The rooms along the corridor: who works here, what they were doing a minute ago, and where a boy could sit behind it.
import * as THREE from 'three';
import { mat } from '../../gfx/materials';
import { Builder } from '../../gfx/builder';
import * as N from '../../kit/int';
import { E } from '../../core/engine';
import { PI, rng, TAU, V } from '../../core/util';
import {
  chromeM,
  clothLamp,
  clothM,
  darkM,
  jars,
  leaf,
  metalM,
  mover,
  paintM,
  paneM,
  part,
  shelving,
  softM,
  tubes,
  wheel,
  woodM,
  wornM,
} from '../works/kit';
import * as Q from '../works/props';
import { NOBODY, STREETS, VALLEY } from './paper';
import { cart, haz, hide, type Ctx } from './shared';
const H = 3;
/** a name plate that stands out into the corridor, to be read from both sides */
export const flag = ({ b, paper }: Ctx, n: string, x: number, y: number, side: number, W = 0.5) => {
  const h = W * paper.at[n].a;
  b.push()
    .t(x, y, side * 1.32)
    .ry(side > 0 ? PI : 0);
  b.use(metalM(), '#2f3a34');
  b.box(0, h / 2 + 0.012, W / 2 + 0.05, 0.014, 0.014, W + 0.1);
  b.box(0, h / 2 - 0.05, 0.008, 0.06, 0.12, 0.016);
  b.box(0, -h / 2 - 0.008, W / 2 + 0.08, 0.012, h + 0.016, W + 0.016);
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.0072, 0, W / 2 + 0.08)
      .ry((s * PI) / 2);
    paper.pic(b, n, 0, 0, 0, W);
    b.pop();
  }
  b.pop();
};
/** a thing on a wall: `yaw` 0 faces +z, PI/2 faces +x */
const on = (b: Builder, x: number, y: number, z: number, yaw: number, f: () => void) => b.at(x, y, z, yaw, f);
const lockerX = (i: number) => -17.5 + i * 0.5;
// ---------------------------------------------------------------- the crew: nine lockers, one of them his
export function crew(C: Ctx) {
  const { w, b, O, paper, plan } = C;
  O.d1 = leaf(w, -13, 0, -1.4, 0, { w: 1.06, col: '#6d7f74', steel: true, pane: [1.3, 1.78, 0.32], dir: 1, use: true }).snap(1.52);
  flag(C, 'sCrew', -12.3, 2.28, -1);
  const front = (q: Builder, i: number, inside = false) => {
    q.use(metalM(), i % 4 === 2 ? '#7d8d7c' : '#6a7c70');
    q.box(0.225, 0.05, 0, 0.444, 1.82, 0.018);
    q.use(darkM(), '#1f2a24');
    for (let k = 0; k < 4; k++) for (const y of [1.62, 0.2]) q.box(0.225, y + k * 0.045, 0.0095, 0.25, 0.012, 0.002);
    q.use(chromeM(), '#a8a898');
    q.box(0.4, 0.92, 0.016, 0.022, 0.11, 0.016);
    q.box(0.4, 0.86, 0.013, 0.04, 0.03, 0.01);
    paper.pic(q, 'lk' + i, 0.225, 1.47, 0.0105, 0.2);
    if (inside) return;
    if (i === 2) {
      q.use(paintM(), '#d8c48a');
      q.push().t(0.2, 1.1, 0.0105).rz(-0.7);
      q.box(0, 0, 0, 0.5, 0.05, 0.002);
      q.pop();
    }
    if (i === 4) {
      /* a corner of something that would not fit */
      q.use(clothM(), '#b8b09a');
      q.box(0.445, 0.4, 0.02, 0.03, 0.16, 0.03, { r: 0.01 });
    }
  };
  for (let i = 0; i < 9; i++) {
    const x = lockerX(i);
    b.use(metalM(), i % 4 === 2 ? '#75856f' : '#64766a');
    if (i !== 6 && i !== 8) {
      b.box(x, 0, -7.075, 0.47, 1.9, 0.48, { r: 0.006 });
      b.at(x - 0.225, 0, -6.824, 0, () => front(b, i));
    } else {
      b.box(x, 0, -7.31, 0.47, 1.9, 0.01);
      for (const s of [1, -1]) b.box(x + s * 0.228, 0, -7.075, 0.014, 1.9, 0.48);
      b.box(x, 1.886, -7.075, 0.47, 0.014, 0.48);
      b.box(x, 0, -7.075, 0.45, 0.06, 0.48);
    }
  }
  w.phys.box(-15.5, -7.07, 4.6, 0.5, 0, 1.9);
  /* swings open towards the room, hinge on the left */
  const door = (i: number, more?: (q: Builder) => void) => {
    const g = part(
      w,
      lockerX(i) - 0.225,
      0,
      -6.824,
      (q) => {
        front(q, i, true);
        more?.(q);
      },
      true,
    );
    return mover(w, (k) => (g.rotation.y = -1.9 * k), { v: 4.5 });
  };
  O.locker = door(6, (q) => {
    /* what a man looks at when he puts on his boots */
    q.push().t(0, 0, -0.011).ry(PI);
    paper.pic(q, 'dez', -0.14, 1.52, 0, 0.115, { rz: 0.03 });
    paper.pic(q, 'draw', -0.225, 1.24, 0, 0.27, { rz: -0.02 });
    q.use(paintM(), '#e4d8b4');
    for (const [x, y, r] of [
      [-0.14, 1.6, 0.2],
      [-0.33, 1.335, -0.5],
      [-0.12, 1.335, 0.5],
    ]) {
      q.push().t(x, y, 0.001).rz(r);
      q.box(0, -0.008, 0, 0.05, 0.016, 0.001);
      q.pop();
    }
    q.pop();
  });
  O.locker2 = door(8);
  O.marcus = V(-14.5, 1.3, -6.7);
  /* a scene that looks at it from close by finds it open, whether it knows about the door or not */
  w.ups.push(() => {
    if (E.cine && O.locker.t < 0.5 && E.cam.position.distanceTo(O.marcus) < 1.6) O.locker.open();
  });
  /* ---- his */
  {
    const x = lockerX(6),
      z = -7.08;
    b.use(metalM(), '#64766a');
    b.box(x, 1.19, z, 0.445, 0.012, 0.46);
    /* lunch, in the pail that was his father's */
    b.push().t(x - 0.075, 1.202, z + 0.06);
    b.use(darkM(), '#23292c');
    b.box(0, 0, 0, 0.25, 0.1, 0.13, { r: 0.008 });
    b.push()
      .t(-0.125, 0.1, 0)
      .rz(-PI / 2);
    b.cyl(0, 0, 0, 0.065, 0.065, 0.25, 14);
    b.pop();
    b.use(chromeM(), '#b8b4a4');
    for (const s of [1, -1]) b.box(s * 0.07, 0.08, 0.066, 0.022, 0.035, 0.006);
    b.tube(
      [
        [-0.05, 0.166, 0],
        [-0.045, 0.19, 0],
        [0.045, 0.19, 0],
        [0.05, 0.166, 0],
      ],
      0.005,
      5,
    );
    paper.pic(b, 'tape', 0, 0.045, 0.0665, 0.1, { rz: 0.03 });
    b.pop();
    /* them, at the lake */
    paper.pic(b, 'mom', x - 0.045, 1.56, -7.3, 0.21, { rz: -0.03 });
    /* and something with a ribbon on it that is not from one person */
    b.push()
      .t(x + 0.145, 1.202, z + 0.08)
      .ry(-0.2);
    b.use(paintM(), '#3f7a6a');
    b.box(0, 0, 0, 0.115, 0.115, 0.115);
    b.use(paintM(), '#e8c23a');
    b.box(0, 0, 0, 0.118, 0.117, 0.022);
    b.box(0, 0, 0, 0.022, 0.117, 0.118);
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.022, 0.124, 0)
        .rz(s * -0.5);
      b.sphere(0, 0, 0, 0.026, 0.011, 0.014, 8, 5);
      b.pop();
    }
    b.pop();
    paper.pic(b, 'tag', x + 0.15, 1.155, z + 0.236, 0.085, { rz: 0.12 });
    b.push().t(x - 0.06, 1.17, z);
    Q.jacket(b, '#34506a', { L: 0.5, W: 0.7, thin: 0.9, trim: '#c8a03a' });
    b.pop();
    Q.boots(b, x, 0.06, z + 0.04, 0.1, '#5a4028', '#c8b48a', 0.13);
    b.use(chromeM(), '#b8b4a4');
    b.bar(x + 0.16, 1.18, z + 0.16, x + 0.16, 1.14, z + 0.16, 0.003, 4);
    O.card = part(w, x + 0.16, 1.14, z + 0.165, (q) => {
      q.use(clothM(), '#2f5a8a');
      for (const s of [1, -1]) q.bar(s * 0.012, -0.09, 0, 0, 0, 0, 0.0025, 4);
      q.use(paintM(), '#f0ead8');
      q.box(0, -0.15, 0, 0.088, 0.06, 0.003, { r: 0.001 });
      q.use(paintM(), '#2f6a8a');
      q.box(0, -0.1, 0.0018, 0.088, 0.01, 0.001);
      q.use(paintM(), '#7a4a30');
      q.box(-0.025, -0.14, 0.0018, 0.022, 0.028, 0.001);
      q.use(darkM(), '#23211d');
      for (let i = 0; i < 3; i++) q.box(0.016, -0.12 - i * 0.009, 0.0018, 0.038, 0.003, 0.001);
    });
    const c: THREE.Object3D = O.card;
    w.ups.push((_d, t) => {
      c.rotation.z = 0.05 * Math.sin(t * 1.3) * (0.3 + O.locker.k);
      /* whoever has it in their hand has it in their hand */
      if (c.visible && O.locker.k > 0.6 && w.actors.some((a) => a.held?.R?.userData?.n === 'key' || a.held?.L?.userData?.n === 'key'))
        c.visible = false;
    });
  }
  /* the empty one has a hanger in it, and room for one */
  b.use(chromeM(), '#a8a898');
  b.bar(lockerX(8) - 0.21, 1.66, -7.08, lockerX(8) + 0.21, 1.66, -7.08, 0.008, 6);
  b.tube(
    [
      [lockerX(8) - 0.02, 1.68, -7.08],
      [lockerX(8), 1.64, -7.08],
      [lockerX(8) - 0.15, 1.55, -7.12],
      [lockerX(8) + 0.15, 1.55, -7.04],
      [lockerX(8), 1.64, -7.08],
    ],
    0.0035,
    4,
  );
  hide(w, lockerX(8), -6.25, 0, false, 'in', { eye: V(lockerX(8), 1.2, -7.02), box: O.locker2, r: 0.75, slit: 0.1 });
  /* on top of them */
  b.use(darkM(), '#e8c23a');
  hat(b, -15.02, 1.9, -7.05, 0.4, '#e8c23a');
  hat(b, -14.45, 1.9, -7.02, -0.3, '#e8e4d8');
  hat(b, -16.5, 1.9, -7.1, 1.2, '#b8402c');
  b.use(woodM(), '#6a4428');
  b.box(-17.3, 1.9, -7.08, 0.6, 0.2, 0.4, { r: 0.02 });
  b.use(mat('kraft'), '#ffffff');
  b.box(-15.75, 1.9, -7.1, 0.4, 0.26, 0.34);
  /* a bench with somebody's evening on it */
  b.use(mat('plank'), '#a88a62');
  b.box(-15.2, 0.42, -4.6, 3, 0.06, 0.4, { solid: { nocam: true } });
  b.use(metalM(), '#5a645c');
  for (const s of [-1.2, 1.2]) {
    b.box(-15.2 + s, 0, -4.6, 0.06, 0.42, 0.06);
    b.box(-15.2 + s, 0, -4.6, 0.08, 0.02, 0.36);
  }
  Q.boots(b, -15.9, 0, -4.98, PI + 0.2, '#3a2c20', '#b8402c');
  Q.boots(b, -14.2, 0, -4.2, 0.5, '#5a4a38', '#c8b48a', 0.16);
  hat(b, -16.2, 0.48, -4.6, 0.8, '#e8c23a');
  b.use(clothM(), '#d8d0b8');
  b.box(-13.95, 0.48, -4.6, 0.36, 0.05, 0.26, { r: 0.02 });
  b.col('#7a9aa8');
  b.box(-13.98, 0.53, -4.59, 0.32, 0.04, 0.22, { r: 0.018 });
  Q.thermos(b, -14.62, 0.48, -4.55, '#6a4a34');
  Q.pasty(b, -14.92, 0.48, -4.62, 0.4, true);
  /* a long trough to wash in, one mirror for eight faces */
  on(b, -17.92, 0, -3.35, PI / 2, () => {
    b.use(mat('tile'), '#c8d8cc');
    b.box(0, 0.62, 0.006, 2.3, 1.36, 0.012);
    b.use(chromeM(), '#a8b0b0');
    b.box(0, 1.28, 0.016, 2.0, 0.55, 0.012);
    b.use(paintM(), '#c8ccc0');
    b.box(0, 0.62, 0.24, 2.1, 0.06, 0.46);
    for (const s of [1, -1]) {
      b.box(0, 0.68, 0.24 + s * 0.215, 2.1, 0.14, 0.03, { r: 0.01 });
      b.box(s * 1.035, 0.68, 0.24, 0.03, 0.14, 0.46, { r: 0.01 });
      b.box(s * 0.8, 0, 0.24, 0.07, 0.62, 0.3);
    }
    b.use(darkM(), '#5a6a68');
    b.box(0, 0.681, 0.24, 2.0, 0.004, 0.4);
    b.use(chromeM(), '#c8c8bc');
    b.bar(-0.95, 1.02, 0.06, 0.95, 1.02, 0.06, 0.017, 7);
    for (let i = 0; i < 4; i++) {
      const x = -0.72 + i * 0.48;
      b.tube(
        [
          [x, 1.02, 0.06],
          [x, 1.06, 0.12],
          [x, 1.05, 0.2],
          [x, 0.98, 0.22],
        ],
        0.012,
        6,
      );
      wheel(b, x, 1.02, 0.09, 0.03, i % 2 ? '#2f5f8a' : '#b03424', 4);
    }
    /* soap on a rope, a nail brush, a towel each and one that is nobody's */
    b.use(paintM(), '#d8b86a');
    b.sphere(-0.3, 0.86, 0.08, 0.035, 0.05, 0.022, 10, 7);
    b.use(clothM(), '#e8e0cc');
    b.bar(-0.3, 0.9, 0.08, -0.24, 1.03, 0.06, 0.004, 4);
    for (let i = 0; i < 3; i++) {
      b.use(clothM(), ['#d8d4c4', '#7a9aa8', '#c89a5a'][i]);
      b.push().t(1.32 + i * 0.27, 1.25, 0.05);
      b.surf(6, 5, (u, v) => [(u - 0.5) * 0.2, -v * 0.52, 0.02 + 0.014 * Math.sin(u * 9 + v * 2 + i)], { flip: true });
      b.pop();
    }
    b.use(woodM(), '#6a4a2c');
    b.box(1.6, 1.24, 0.012, 0.86, 0.05, 0.022);
    b.solid(0, 0, 0.24, 2.1, 0.85, 0.48, { nocam: true });
  });
  O.trough = V(-17.6, 1, -3.35);
  /* a radiator, and everything that is wet */
  on(b, -16.4, 0, -1.5, PI, () => {
    radiator(b, 0, 0.12, 1.3);
    const c = ['#c8c0a8', '#a83a2c', '#c8c0a8', '#4a6a58', '#d8a83a'];
    for (let i = 0; i < 5; i++) {
      b.use(clothM(), c[i]);
      b.push()
        .t(-0.5 + i * 0.25, 0.77, 0.14)
        .rx(0.2);
      if (i === 4) {
        /* one left glove */
        b.box(0, -0.12, 0.05, 0.09, 0.14, 0.03, { r: 0.012 });
        for (let k = 0; k < 4; k++) b.box(-0.032 + k * 0.022, -0.2, 0.05, 0.017, 0.085, 0.022, { r: 0.007 });
        b.box(0.055, -0.13, 0.05, 0.02, 0.06, 0.02, { r: 0.007 });
      } else {
        b.box(0, -0.2, 0.05, 0.085, 0.24, 0.028, { r: 0.012 });
        b.box(0, -0.24, 0.085, 0.082, 0.07, 0.1, { r: 0.02 });
      }
      b.pop();
    }
  });
  /* what everybody ought to know */
  on(b, -10.49, 1.58, -3.5, -PI / 2, () => {
    b.use(woodM(), '#7a5230');
    b.box(0, -0.56, 0.008, 1.76, 1.12, 0.02);
    b.use(clothM(), '#b08a58');
    b.box(0, -0.52, 0.016, 1.68, 1.04, 0.008);
    paper.pic(b, 'duty', -0.5, 0.1, 0.0215, 0.62, { rz: 0.01, curl: 0.015 });
    paper.pic(b, 'potluck', 0.16, 0.18, 0.0215, 0.42, { rz: -0.04, curl: 0.02 });
    paper.pic(b, 'glove', 0.6, 0.24, 0.0215, 0.33, { rz: 0.05, curl: 0.02 });
    paper.pic(b, 'boat', 0.58, -0.09, 0.0215, 0.32, { rz: -0.03, curl: 0.03 });
    paper.pic(b, 'swim', 0.12, -0.33, 0.0215, 0.36, { rz: 0.02 });
    b.use(paintM(), '#b8301c');
    for (const [x, y] of [
      [-0.5, 0.34],
      [0.16, 0.37],
      [0.6, 0.35],
      [0.58, 0.0],
      [0.12, -0.25],
    ])
      b.sphere(x, y, 0.03, 0.009, 0.009, 0.007, 7, 5);
  });
  O.board = V(-10.6, 1.6, -3.5);
  on(b, -10.49, 1.35, -5.15, -PI / 2, () => {
    b.use(paintM(), '#e8e4d8');
    b.box(0, 0, 0.07, 0.4, 0.34, 0.13, { r: 0.01 });
    b.use(paintM(), '#a82c1c');
    b.box(0, 0.12, 0.138, 0.045, 0.14, 0.004);
    b.box(0, 0.167, 0.138, 0.14, 0.045, 0.004);
  });
  /* oilskins, for the days when it comes over the top */
  b.use(metalM(), '#5a645c');
  b.bar(-13.02, 1.78, -6.98, -11.86, 1.78, -6.98, 0.016, 7);
  for (const x of [-13.0, -11.88]) b.bar(x, 1.78, -6.98, x, 1.92, -7.32, 0.012, 6);
  for (const [x, c, L, yaw] of [
    [-12.76, '#d8a82c', 0.98, 0.62],
    [-12.4, '#33485c', 0.86, 0.42],
    [-12.04, '#d8a82c', 1.02, 0.5],
  ] as [number, string, number, number][]) {
    b.push().t(x, 1.755, -6.98).ry(yaw);
    Q.jacket(b, c, { L, thin: 0.95, oil: true });
    b.pop();
  }
  for (let i = 0; i < 3; i++) Q.boots(b, -12.78 + i * 0.34, 0, -7.08, 0.05 * i, ['#23261f', '#3a4a2f', '#23261f'][i], '#8a8a6a', 0.13);
  hide(w, -12.0, -6.5, 0, false, 'behind', { eye: V(-12.35, 1.28, -7.12) });
  /* a cart of towels in the corner */
  cart(b, -17.15, -5.35, PI / 2, '#c4b898');
  hide(w, -17.2, -6.36, 0.5, true, 'behind', { eye: V(-17.35, 0.85, -6.3) });
  Q.wasteBin(b, -11.0, 0, -1.85, '#5a6a5e', 2);
  Q.wallSwitch(b, -13.95, 1.25, -1.49, true);
  O.crewTube = tubes(
    w,
    [
      [-15.4, H, -4.0, 0],
      [-12.4, H, -4.9, 0],
    ],
    { tag: 'crew', i: 12, r: 7.5, c: '#dff0dc', k: 2.6 },
  );
  plan.key('crew', [-15.4, 2.9, -3.4], [-14.9, 0, -5.6], '#e8f4de', 60, 1.1, 9, { l: O.crewTube[0] });
}
/** a hard hat */
export function hat(b: Builder, x: number, y: number, z: number, yaw: number, col: string) {
  b.at(x, y, z, yaw, () => {
    b.use(darkM(), col);
    b.surf(
      16,
      6,
      (u, v) => {
        const a = u * TAU,
          q = (v * PI) / 2,
          r = 0.125 * Math.cos(q);
        return [Math.sin(a) * r, 0.02 + 0.125 * Math.sin(q), Math.cos(a) * r * 1.16];
      },
      { closed: true },
    );
    b.surf(
      16,
      1,
      (u, v) => {
        const a = u * TAU,
          r = 0.12 + v * (0.018 + 0.05 * Math.max(0, Math.cos(a)));
        return [Math.sin(a) * r, 0.024 - v * 0.012, Math.cos(a) * r * 1.16];
      },
      { closed: true, flip: true },
    );
    b.box(0, 0.12, 0, 0.026, 0.03, 0.24, { r: 0.012 });
  });
}
/** ribs of iron, W wide, standing against a wall behind it */
export function radiator(b: Builder, x: number, z: number, W: number, col = '#b8b49c') {
  b.use(paintM(), col);
  const n = Math.round(W / 0.085);
  for (let i = 0; i < n; i++) b.box(x - W / 2 + (i + 0.5) * (W / n), 0.1, z, W / n - 0.018, 0.64, 0.13, { r: 0.02 });
  for (const y of [0.16, 0.66]) b.box(x, y, z, W, 0.05, 0.05);
  b.use(chromeM(), '#a8a48c');
  b.cyl(x + W / 2 + 0.05, 0, z, 0.016, 0.016, 0.22, 7);
  b.sphere(x + W / 2 + 0.05, 0.25, z, 0.03, 0.025, 0.03, 8, 6);
  b.solid(x, 0, z, W, 0.75, 0.16, { nocam: true });
}
// ---------------------------------------------------------------- behind the dials: a way round, and the best kept secret of the night shift
export function cableWay({ w, b, leds, paper }: Ctx) {
  /* the back of the big board */
  b.push().t(-6.05, 0, -7.49).ry(PI);
  b.use(metalM(), '#4a544c');
  for (let i = 0; i <= 6; i++) b.box(-2.8 + i * 0.933, 0, 0.03, 0.05, 2.18, 0.06);
  for (const y of [0.1, 1.02, 2.1]) b.box(0, y, 0.03, 5.65, 0.05, 0.05);
  const r = rng(31);
  for (let i = 0; i < 24; i++) {
    const c = i % 6,
      k = Math.floor(i / 6),
      x = 2.1 - k * 1.4 + [-0.34, 0.34, -0.42, 0, 0.42, 0][c],
      y = c < 2 ? 1.78 : c < 5 ? 1.42 : 1.16;
    b.use(darkM(), '#23211d');
    b.push()
      .t(x, y, 0.02)
      .rx(PI / 2);
    b.cyl(0, 0, 0, c < 2 ? 0.11 : 0.075, c < 2 ? 0.1 : 0.07, 0.07, 12);
    b.pop();
    leds.put(b, x + 0.03, y + 0.035, 0.092, 0.022, 0.022, '#ffb45e', k === 3 && c < 5 ? 0.3 : 2.4, { g: 11, d: 0.02 });
    b.use(darkM(), r.pick(['#a83a2c', '#c8a03a', '#2f5a7a', '#23211d', '#d8d0b8']));
    b.tube(
      [
        [x, y, 0.09],
        [x + r.r(-0.05, 0.05), y - 0.12, 0.13],
        [x * 0.86 + r.r(-0.1, 0.1), 1.0 + r() * 0.06, 0.12],
        [x * 0.86, 0.6, 0.06],
        [x * 0.86, 0.1, 0.05],
      ],
      0.006,
      5,
      false,
    );
  }
  /* relays, each with an opinion */
  for (let k = 0; k < 3; k++) {
    b.use(metalM(), '#3c4640');
    b.box(-2.0 + k * 1.9, 0.3, 0.05, 0.9, 0.5, 0.09);
    b.use(paneM(), '#a8b8b0');
    b.pic(-2.0 + k * 1.9, 0.55, 0.099, 0.86, 0.46);
    for (let i = 0; i < 10; i++)
      leds.put(b, -2.36 + k * 1.9 + (i % 5) * 0.18, 0.46 + Math.floor(i / 5) * 0.18, 0.096, 0.016, 0.03, '#ffb03a', 1.8, {
        g: 11,
        r: r() < 0.6 ? 21 + r() * 5 : 0,
        ph: r(),
      });
  }
  b.pop();
  /* cables, more every year */
  b.use(metalM(), '#5a625a');
  for (let i = 0; i < 5; i++) for (const y of [1.35, 1.7, 2.02]) b.box(-11.2 + i * 2.1, y, -8.62, 0.04, 0.03, 0.26);
  for (let i = 0; i < 16; i++) {
    const y = [1.38, 1.73, 2.05][i % 3] + 0.02,
      z = -8.71 + (i % 5) * 0.042;
    b.use(darkM(), ['#1c1a18', '#23211d', '#5a2a20', '#1c1a18', '#3a4a50', '#1c1a18', '#6a5a2c'][i % 7]);
    b.tube(
      [-11.75, -9.4, -7, -4.6, -2.25].map((x) => [x, y + r() * 0.03, z]),
      r.r(0.013, 0.024),
      5,
      false,
    );
  }
  /* here somebody sleeps from two to four */
  b.push().t(-7.0, 0, -8.42);
  b.use(clothM(), '#7a8a94');
  b.box(0, 0, 0, 1.75, 0.11, 0.6, { r: 0.04 });
  b.use(clothM(), '#8a4a34');
  b.surf(10, 6, (u, v) => [-0.1 + u * 0.95, 0.125 + 0.03 * Math.sin(u * 11) * Math.sin(v * 7 + 1), -0.31 + v * 0.62], { flip: true });
  Q.pillow(b, -0.62, 0.1, 0.0, PI / 2, '#e4dcc8', 0.42);
  b.pop();
  N.books(b, -8.2, 0, -8.5, 3, 41);
  Q.mug(b, -8.12, 0, -8.22, '#c88a5a', { full: false });
  b.push().t(-7.1, 1.05, -8.745).ry(0);
  paper.pic(b, 'nap', 0, 0, 0.004, 0.34, { rz: -0.03 });
  b.pop();
  w.light(-6.1, 1.7, -8.0, '#ffb868', 7, 6.5, { tag: 'cable' });
  w.light(-11, 1.8, -8.2, '#ffb868', 3.5, 4, { tag: 'cable' });
}
// ---------------------------------------------------------------- the control room: a wall that can be read in the dark
export const COLS = [-2.1, -0.7, 0.7, 2.1];
export function control(C: Ctx) {
  const { w, b, O, leds, dials, paper, plan } = C;
  O.d2 = leaf(w, -4, 0, -1.4, 0, { w: 1.06, col: '#6d7f74', steel: true, pane: [1.1, 1.82, 0.2], dir: 1, use: true }).snap(1.52);
  flag(C, 'sCtl', -3.28, 2.28, -1);
  const r = rng(17);
  /* the board */
  b.push().t(-6.05, 0, -7.3);
  b.use(metalM(), '#3d4f46');
  b.box(0, 0, 0.14, 5.7, 2.32, 0.28, { r: 0.02, solid: true });
  b.col('#2f3f38');
  for (const x of [-2.84, -1.4, 0, 1.4, 2.84]) b.box(x, 0.1, 0.285, 0.05, 2.2, 0.02);
  b.box(0, 0.08, 0.285, 5.7, 0.06, 0.03);
  b.use(metalM(), '#55675c');
  b.box(0, 0.86, 0.4, 5.6, 0.05, 0.26, { r: 0.012 });
  b.col('#46584e');
  b.box(0, 0.14, 0.34, 5.6, 0.72, 0.12);
  COLS.forEach((x, k) => {
    paper.pic(b, 'unit' + k, x, 2.13, 0.283, 0.4);
    const dead = k === 3,
      dial = (i: number, dx: number, y: number, R: number, red?: number) => {
        const ch = k * 6 + i;
        b.use(chromeM(), '#5a625c');
        b.push()
          .t(x + dx, y, 0.28)
          .rx(PI / 2);
        b.cyl(0, 0, 0, R * 1.1, R * 1.1, 0.02, 24, { cap: false });
        b.pop();
        dials.round(b, x + dx, y, 0.284, R, ch, { dark: true, red, d: 0.015 });
        dials.set(ch, dead ? 0 : r.r(0.42, 0.7), dead ? 0 : 0.012 + r() * 0.02);
      };
    dial(0, -0.32, 1.8, 0.155, 0.8);
    dial(1, 0.32, 1.8, 0.155);
    dial(2, -0.42, 1.45, 0.095);
    dial(3, 0, 1.45, 0.095, 0.86);
    dial(4, 0.42, 1.45, 0.095);
    if (k % 2 === 0) dials.chart(b, x, 1.17, 0.284, 0.62, k * 3 + 1);
    else {
      for (const q of [-0.2, 0.2]) dials.edge(b, x + q, 1.17, 0.284, 0.07, 0.26, k * 6 + 5);
      dials.set(k * 6 + 5, dead ? 0 : 0.6, dead ? 0 : 0.03);
    }
    /* two lamps say whether she is running. Gladys is not */
    leds.put(b, x - 0.045, 1.985, 0.284, 0.04, 0.04, '#5aff8a', dead ? 0.12 : 2.0, { g: 0 });
    leds.put(b, x + 0.045, 1.985, 0.284, 0.04, 0.04, '#ff4a2a', dead ? 2.0 : 0.12, { g: 0 });
    for (let i = 0; i < 4; i++) {
      const q = x - 0.45 + i * 0.3;
      b.use(darkM(), '#141311');
      b.push().t(q, 0.915, 0.42);
      b.cyl(0, 0, 0, 0.035, 0.03, 0.02, 12);
      b.push().ry(dead ? 0.8 : -0.5 + 0.2 * r());
      b.box(0, 0.015, 0, 0.022, 0.055, 0.1, { r: 0.009 });
      b.pop();
      b.pop();
      leds.put(b, q, 0.93, 0.535, 0.018, 0.018, r.pick(['#5aff8a', '#ffb03a', '#5aff8a']), dead ? 0.1 : r() < 0.8 ? 1.9 : 0.2, { g: 0 });
    }
  });
  b.pop();
  dials.clock(b, -6.05, 2.62, -7.31, 0.2);
  O.dialWall = V(-6.05, 1.5, -7.0);
  /* where he sits */
  b.push().t(-6.15, 0, -4.75).ry(PI);
  b.use(metalM(), '#4a5c52');
  b.box(0, 0, 0.02, 2.5, 0.7, 0.55, { solid: { nocam: true } });
  b.col('#3a4a42');
  for (const s of [-0.62, 0.62]) b.box(s, 0.08, -0.262, 1.1, 0.56, 0.01);
  b.push().t(0, 0.73, 0).rx(0.13);
  b.use(metalM(), '#6a7c70');
  b.box(0, 0, 0, 2.6, 0.035, 0.74, { r: 0.01 });
  for (let i = 0; i < 3; i++) {
    b.push()
      .t(-0.95 + i * 0.27, 0.036, -0.18)
      .rx(-PI / 2);
    dials.round(b, 0, 0, 0, 0.09, 24 + i, { dark: true, d: 0.014 });
    b.pop();
    dials.set(24 + i, 0.4 + i * 0.12, 0.02);
  }
  for (let i = 0; i < 12; i++) {
    b.push()
      .t(-1.12 + (i % 6) * 0.11, 0.036, 0.06 + Math.floor(i / 6) * 0.1)
      .rx(-PI / 2);
    leds.put(b, 0, 0, 0, 0.05, 0.05, ['#ffb03a', '#5aff8a', '#ffb03a', '#e8e4d0', '#5aff8a', '#ff4a2a'][(i * 5) % 6], r() < 0.55 ? 1.3 : 0.12, {
      g: 0,
      d: 0.012,
    });
    b.pop();
  }
  paper.flat(b, 'watch', 0.25, 0.037, 0.06, PI + 0.08, 0.36);
  paper.flat(b, 'cross', 0.78, 0.037, 0.1, PI - 0.3, 0.2);
  b.use(paintM(), '#d8a83a');
  b.push().t(0.86, 0.041, 0.02).ry(0.9);
  b.box(0, 0, 0, 0.17, 0.007, 0.007);
  b.pop();
  b.pop();
  b.pop();
  O.log = V(-6.4, 0.85, -4.75);
  Q.mug(b, -7.02, 0.79, -4.6, '#e8e0cc', { full: true, yaw: 2 });
  N.deskphone(w, [-5.12, 0.785, -4.62, PI - 0.4], '#23211e');
  N.swivel(w, [-6.6, 0, -3.72, PI - 0.25], '#3f4a3c');
  /* the left one. Whoever sits there minds the dam */
  O.loonSeat = Object.assign(V(-6.6, 0.5, -3.72), { yaw: PI - 0.25 });
  N.swivel(w, [-5.35, 0, -3.5, PI + 0.9], '#3f4a3c');
  b.use(clothM(), '#34506a');
  b.box(-5.2, 0.68, -3.62, 0.36, 0.34, 0.05, { r: 0.02 });
  O.deskLamp = N.lamp(w, [-7.25, 0.77, -4.72, PI - 0.6], 'desk', { i: 2.6, r: 4.6, shade: '#2f5a4a', tag: 'ctl', c: '#ffd08a' });
  /* ---- the valley, and every lamp in it */
  on(b, -8.915, 1.66, -4.3, PI / 2, () => {
    const W = 2.5,
      h = (W * VALLEY.h) / VALLEY.w;
    b.use(metalM(), '#2f3f38');
    b.box(0, -h / 2 - 0.06, 0.012, W + 0.12, h + 0.12, 0.04, { r: 0.01 });
    paper.pic(b, 'valley', 0, 0, 0.034, W);
    const at = (u: number, v: number, c: string, k: number, g: number, s = 0.018) =>
      leds.put(b, (u - 0.5) * W, (0.5 - v) * h, 0.036, s, s, c, k, { g, d: 0.01 });
    for (const [u, v] of STREETS) at(u, v, '#ffc870', 2.4, 2);
    at(NOBODY[0], NOBODY[1], '#ffc870', 2.6, 3, 0.02);
    for (let i = 0; i < 4; i++) at(0.19 + i * 0.034, 0.81, '#5aff8a', i === 3 ? 0.15 : 2, 0, 0.014);
    /* one button */
    b.use(metalM(), '#46584e');
    b.box(0, -h / 2 - 0.2, 0.02, 0.26, 0.12, 0.04, { r: 0.008 });
    b.use(darkM(), '#a82c1c');
    b.push()
      .t(0, -h / 2 - 0.14, 0.04)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.026, 0.024, 0.02, 14);
    b.pop();
  });
  O.map = V(-8.75, 1.2, -4.3);
  leds.set(3, 0);
  /* ---- breakers, floor to ceiling, and the panel that matters */
  const bank = (z: number, W: number, n: number) =>
    on(b, -2.09, 0, z, -PI / 2, () => {
      b.use(metalM(), '#64766a');
      b.box(0, 0, 0.14, W, 2.2, 0.28, { r: 0.01, solid: true });
      const g = W / n;
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 3; k++) {
          const x = -W / 2 + (i + 0.5) * g,
            y = 0.42 + k * 0.6;
          b.use(metalM(), '#76887c');
          b.box(x, y - 0.24, 0.284, g - 0.05, 0.54, 0.012);
          b.use(darkM(), '#1c1f1d');
          b.box(x, y - 0.1, 0.3, 0.13, 0.24, 0.05, { r: 0.008 });
          const up = !(i === n - 1 && k === 0);
          b.use(darkM(), '#b03424');
          b.push()
            .t(x, y + 0.02, 0.32)
            .rx(up ? -0.6 : 0.6);
          b.box(0, 0, 0.03, 0.03, 0.026, 0.09, { r: 0.007 });
          b.pop();
          leds.put(b, x, y + 0.23, 0.29, 0.026, 0.026, up ? '#5aff8a' : '#ff4a2a', 1.8, { g: 4 });
          b.use(paintM(), '#e8e0cc');
          b.box(x, y + 0.155, 0.291, 0.13, 0.03, 0.002);
        }
    });
  bank(-2.5, 1.7, 4);
  bank(-6.1, 1.5, 4);
  b.push()
    .t(-2.1, 1.35, -4.4)
    .ry(-PI / 2);
  b.use(metalM(), '#6a746a');
  b.box(0, -0.5, 0.03, 1.3, 1.0, 0.18, { r: 0.012 });
  b.use(metalM(), '#7c867a');
  b.box(0, -0.46, 0.125, 1.2, 0.82, 0.014, { r: 0.004 });
  b.use(mat(null, { map: haz(1), rough: 0.6, key: 'haz' }));
  b.pic(0, 0.44, 0.1215, 1.26, 0.1);
  b.use(chromeM(), '#b8b4a4');
  b.box(0.5, -0.1, 0.145, 0.03, 0.14, 0.03, { r: 0.008 });
  leds.put(b, -0.46, 0.27, 0.133, 0.03, 0.03, '#ffb03a', 2.2, { g: 4, r: 1.6 });
  b.pop();
  b.use(metalM(), '#5a645c');
  for (const z of [-4.9, -3.9]) b.box(-2.12, 1.85, z, 0.08, 1.15, 0.08);
  O.panel = V(-2.3, 1.35, -4.4);
  /* ---- a cupboard with two doors. There is room in it, if you do not mind the lamps */
  b.push().t(-8.35, 0, -1.76).ry(PI);
  b.use(metalM(), '#5f6f64');
  b.box(0, 0, -0.235, 0.94, 1.96, 0.02);
  for (const s of [1, -1]) b.box(s * 0.46, 0, 0, 0.02, 1.96, 0.5);
  b.box(0, 1.94, 0, 0.94, 0.02, 0.5);
  b.box(0, 0, 0, 0.94, 0.07, 0.5);
  b.box(0, 1.5, 0, 0.9, 0.014, 0.44);
  b.use(paneM(), '#e8f0f0');
  for (let i = 0; i < 6; i++) b.sphere(-0.34 + i * 0.13, 1.575, 0.05 - (i % 2) * 0.1, 0.03, 0.04, 0.03, 8, 6);
  b.use(mat('kraft'), '#ffffff');
  b.box(0.3, 1.515, -0.1, 0.2, 0.18, 0.16);
  b.box(-0.24, 1.97, 0, 0.36, 0.22, 0.34);
  b.solid(0, 0, -0.22, 0.94, 1.96, 0.06);
  for (const s of [1, -1]) b.solid(s * 0.46, 0, 0, 0.04, 1.96, 0.5);
  b.pop();
  const leafs = [1, -1].map((s) =>
    part(
      w,
      -8.35 - s * 0.46,
      0,
      -2.02,
      (q) => {
        q.use(metalM(), '#6d7f72');
        q.box(s * 0.228, 0.05, 0, 0.45, 1.88, 0.02);
        q.use(chromeM(), '#b8b4a4');
        q.box(s * 0.415, 0.9, -0.018, 0.02, 0.14, 0.02);
        if (s > 0) {
          q.push().ry(PI);
          paper.pic(q, 'fuse', -0.2, 1.62, 0.011, 0.3, { rz: 0.03 });
          q.pop();
        }
      },
      true,
    ),
  );
  O.cupCol = w.phys.box(-8.35, -2.02, 0.92, 0.05, 0, 1.96);
  O.cupboard = mover(w, (k) => leafs.forEach((g, i) => (g.rotation.y = (i ? -1 : 1) * 1.75 * k)), { v: 4.5 });
  O.cupboard.snap(0.12);
  hide(w, -8.3, -2.55, PI, true, 'in', { eye: V(-8.35, 1.16, -1.84), box: O.cupboard });
  Q.wallSwitch(b, -4.85, 1.25, -1.49, true);
  Q.wasteBin(b, -4.75, 0, -4.95, '#5a6a5e', 3);
  O.ctlTube = tubes(w, [[-5.6, H, -3.4, 0]], { tag: 'ctl', i: 9, r: 7, c: '#d4e6d4', k: 2 });
  plan.key('ctl', [-7.0, 2.3, -4.1], [-5.8, 0.5, -5.4], '#ffd9a0', 22, 1.2, 7.5, { l: O.deskLamp });
}
// ---------------------------------------------------------------- an old man lives here. He would not put it that way
export function office(C: Ctx) {
  const { w, b, O, dials, paper, plan } = C;
  O.d3 = leaf(w, 3, 0, -1.4, 0, {
    w: 1.06,
    col: '#8a6844',
    pane: [1.0, 1.82, 0.15],
    dir: 1,
    use: true,
    locked: true,
    more: (q, W) => paper.pic(q, 'notnow', W / 2, 1.5, 0.012, 0.34, { rz: -0.04 }),
  });
  flag(C, 'sVale', 3.8, 2.28, -1);
  N.rug(w, [5, 0, -4.4, 0], 3.4, 2.4, '#5a2f28', '#b8904a', '#2c3f38');
  N.table(w, [6.6, 0, -4.4, -PI / 2], 1.9, 0.95, 0.77, '#6a4428');
  b.use(woodM(), '#5c3a22');
  for (const z of [-5.02, -3.78]) b.box(6.72, 0.05, z, 0.62, 0.66, 0.42);
  b.use(chromeM(), '#b8964a');
  for (const z of [-5.02, -3.78]) for (let i = 0; i < 3; i++) b.box(7.04, 0.18 + i * 0.2, z, 0.014, 0.02, 0.12);
  N.swivel(w, [7.7, 0, -4.4, -PI / 2], '#4a2f24');
  N.chair(w, [5.3, 0, -4.4, PI / 2 + 0.2], '#6a4428', '#5a2f28');
  O.lamp = N.lamp(w, [6.7, 0.77, -3.7, -2], 'desk', { i: 2.8, r: 5, shade: '#2f5a4a', tag: 'office' });
  N.deskphone(w, [6.85, 0.77, -4.86, -1.2]);
  Q.mug(b, 6.35, 0.77, -3.82, '#d8d0bc', { full: true });
  /* the ledger, open where it is always open */
  b.push()
    .t(6.5, 0.775, -4.35)
    .ry(-PI / 2 + 0.1);
  b.use(mat('kraft'), '#6a3a2c');
  b.box(0, 0, 0, 0.62, 0.03, 0.42, { r: 0.004 });
  b.use(paintM(), '#efe4c8');
  for (const s of [1, -1]) b.box(s * 0.148, 0.03, 0, 0.285, 0.018, 0.39);
  b.use(darkM(), '#3a342c');
  for (const s of [1, -1]) for (let i = 0; i < 15; i++) b.box(s * 0.148 - 0.02, 0.0485, -0.17 + i * 0.024, 0.2 - (i % 4) * 0.02, 0.0006, 0.004);
  b.use(paintM(), '#a82c1c');
  b.box(0.02, 0.05, 0.16, 0.012, 0.002, 0.24);
  b.pop();
  O.ledger = V(6.4, 0.95, -4.35);
  /* 1986 is on the desk. All the others are on the shelf */
  paper.flat(b, 'diary', 6.42, 0.776, -5.02, -PI / 2 - 0.12, 0.34);
  O.diary = V(6.4, 0.85, -5.0);
  /* the bell, as he drew it */
  on(b, 0.7, 1.6, -4.2, PI / 2, () => {
    b.use(woodM(), '#4a3020');
    b.box(0, -0.75, 0, 1.18, 1.52, 0.03);
    paper.pic(b, 'plan', 0, 0.01, 0.0165, 1.1);
  });
  O.plan = V(0.9, 1.6, -4.2);
  N.files(w, [1.05, 0, -5.55, PI / 2], 1, 1.34, '#6a7466');
  Q.plant(b, 1.05, 1.34, -5.55, 0.9, '#8a8a7c', 4, true);
  /* ---- a cot, made the way they taught him in 1943 */
  b.push().t(2.15, 0, -6.93);
  b.use(metalM(), '#4a5450');
  for (const s of [1, -1]) {
    b.tube(
      [
        [s * 0.96, 0, -0.34],
        [s * 0.96, 0.72, -0.34],
        [s * 0.96, 0.8, -0.24],
        [s * 0.96, 0.8, 0.24],
        [s * 0.96, 0.72, 0.34],
        [s * 0.96, 0, 0.34],
      ],
      0.016,
      7,
    );
    for (const z of [-0.14, 0, 0.14]) b.bar(s * 0.96, 0.32, z, s * 0.96, 0.8, z, 0.008, 5);
    b.bar(-0.96, 0.32, s * 0.33, 0.96, 0.32, s * 0.33, 0.014, 6);
  }
  b.use(clothM(), '#d8d0bc');
  b.box(0, 0.33, 0, 1.86, 0.13, 0.68, { r: 0.04 });
  b.use(clothM(), '#3f4f58');
  b.box(0.22, 0.345, 0, 1.42, 0.135, 0.71, { r: 0.03 });
  b.col('#e4dcc8');
  b.box(-0.46, 0.46, 0, 0.14, 0.03, 0.705, { r: 0.012 });
  Q.pillow(b, -0.72, 0.44, 0, PI / 2, '#ece4d0', 0.5);
  b.solid(0, 0.3, 0, 1.96, 0.3, 0.72, { nocam: true });
  b.pop();
  hide(w, 2.15, -6.15, 0, true, 'under', { eye: V(2.1, 0.1, -6.9) });
  Q.boots(b, 1.5, 0, -6.45, 0.05, '#2a2019', '#1c1a18', 0.11);
  /* a suitcase that has been packed since the first winter */
  b.push().t(3.5, 0, -7.0).ry(0.08);
  b.use(woodM(), '#6a4426');
  b.box(0, 0, 0, 0.6, 0.42, 0.2, { r: 0.02 });
  b.use(chromeM(), '#b8964a');
  for (const s of [1, -1]) b.box(s * 0.2, 0.32, 0.102, 0.045, 0.05, 0.008);
  b.use(darkM(), '#3a2418');
  b.box(0, 0.42, 0, 0.14, 0.025, 0.03, { r: 0.008 });
  for (const s of [1, -1]) b.box(s * 0.12, 0, 0, 0.03, 0.422, 0.204);
  b.pop();
  O.suitcase = V(3.5, 0.4, -6.9);
  /* the only window he has, and he has hung curtains on it */
  paper.pic(b, 'window', 2.05, 1.68, -7.31, 0.5);
  N.curtains(b, 2.05, 1.5, -7.27, 0.52, 0.5, '#7a8a6a', 0.24);
  O.window = V(2.05, 1.68, -7.25);
  /* one cup, one spoon, one pan, seven tins */
  b.use(woodM(), '#5c3a22');
  b.box(4.32, 0, -7.1, 0.62, 0.72, 0.42, { solid: { nocam: true } });
  b.use(darkM(), '#23211d');
  b.box(4.2, 0.72, -7.1, 0.3, 0.07, 0.3, { r: 0.01 });
  b.use(chromeM(), '#8a8a80');
  b.cyl(4.2, 0.79, -7.1, 0.1, 0.1, 0.012, 16);
  b.use(metalM(), '#7a8a94');
  b.cyl(4.2, 0.802, -7.1, 0.095, 0.105, 0.1, 16, { cap: false });
  b.bar(4.3, 0.88, -7.08, 4.5, 0.9, -7.0, 0.009, 6);
  b.use(paintM(), '#8a9a4a');
  b.cyl(4.2, 0.86, -7.1, 0.1, 0.1, 0.004, 16);
  for (let i = 0; i < 7; i++) {
    const x = 4.42 + (i % 3) * 0.078 - (i > 2 ? (i > 4 ? 0 : 0.02) : 0),
      y = 0.72 + Math.floor(i / 3) * 0.105;
    can(b, paper, x, y, -7.2 + (i % 2) * 0.012);
  }
  Q.mug(b, 4.52, 0.72, -6.97, '#e8e0cc', { full: false });
  /* ---- thirty-five years of one lake */
  b.push().t(6.0, 0, -7.32);
  b.use(woodM(), '#4a3020');
  b.box(0, 1.66, 0.008, 2.72, 0.66, 0.02);
  paper.pic(b, 'level', 0, 1.99, 0.0195, 2.62);
  b.use(woodM(), '#5c3a22');
  b.box(0, 1.22, 0.1, 1.44, 0.03, 0.21);
  for (const s of [1, -1]) b.box(s * 0.7, 1.12, 0.09, 0.025, 0.1, 0.17);
  b.use(darkM(), '#4a231c');
  b.box(-0.02, 1.25, 0.09, 1.18, 0.198, 0.15);
  paper.pic(b, 'spines', -0.02, 1.35, 0.1665, 1.18, { h: 0.2 });
  b.pop();
  O.diaries = V(6.0, 1.35, -7.1);
  O.level = V(6.0, 1.95, -7.2);
  /* the pen that must never stop, and what he listens to at night */
  b.push().t(6.0, 0, -7.02);
  b.use(woodM(), '#5c3a22');
  b.box(0, 0.72, 0, 1.9, 0.04, 0.58, { r: 0.01 });
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * 0.9, 0, sz * 0.24, 0.05, 0.72, 0.05);
  b.solid(0, 0, 0, 1.9, 0.76, 0.58, { nocam: true });
  b.use(woodM(), '#7a4f2c');
  b.box(-0.45, 0.76, 0, 0.72, 0.07, 0.36, { r: 0.008 });
  b.push().t(-0.45, 0.83, 0.03).rx(-0.35);
  dials.chart(b, 0, 0.1, 0, 0.62, 5);
  b.use(woodM(), '#6a4426');
  b.box(0, -0.02, -0.02, 0.68, 0.24, 0.03);
  b.pop();
  b.use(paneM(), '#a8b8b8');
  b.box(-0.45, 0.83, 0.02, 0.7, 0.2, 0.3);
  b.push().t(-0.02, 0.76, 0.24).rx(-0.25);
  paper.pic(b, 'off', 0, 0.045, 0.0, 0.25);
  b.pop();
  /* the machine that hears the lake. It has two reels and never comes to the end */
  b.use(metalM(), '#4a5450');
  b.box(0.52, 0.76, -0.02, 0.56, 0.4, 0.3, { r: 0.012 });
  b.use(metalM(), '#7a827a');
  b.box(0.52, 0.78, 0.131, 0.52, 0.36, 0.006);
  dials.vu(b, 0.52, 0.85, 0.135, 0.14, 28);
  dials.set(28, 0.12, 0.05);
  C.leds.put(b, 0.72, 0.85, 0.135, 0.018, 0.018, '#ff4a2a', 2.2, { g: 8 });
  for (const s of [1, -1]) {
    b.use(darkM(), '#1c1a18');
    b.push()
      .t(0.52 + s * 0.2, 0.85, 0.135)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.018, 0.016, 0.02, 10);
    b.pop();
  }
  b.pop();
  O.reels = [-1, 1].map((s) => part(w, 6.52 + s * 0.125, 1.04, -6.884, (q) => Q.reel(q, 0, 0, 0, 0.105, s < 0 ? 0.75 : 0.5, '#c8c4b4')));
  O.listening = 1;
  w.ups.push((dt) => {
    for (const g of O.reels) g.rotation.z -= dt * 0.9 * O.listening;
  });
  Q.headphones(b, 7.06, 0.78, -6.98, 0.3);
  O.phones = V(6.95, 0.9, -6.9);
  Q.sag(b, [7.0, 0.77, -7.0], [6.8, 0.86, -6.9], 0.04, 0.004);
  /* ---- behind his chair: what he cannot look at while he works, and has turned round anyway */
  const ph = new THREE.Group();
  ph.position.set(9.1, 1.62, -4.4);
  ph.rotation.y = -PI / 2;
  w.scene.add(ph);
  const pf = part(w, 0, 0, 0, (q) => {
    q.use(woodM(), '#3a2418');
    q.box(0, -0.215, -0.006, 0.66, 0.02, 0.026);
    q.box(0, 0.195, -0.006, 0.66, 0.02, 0.026);
    for (const s of [1, -1]) q.box(s * 0.32, -0.215, -0.006, 0.02, 0.43, 0.026);
    paper.pic(q, 'back', 0, 0, 0.004, 0.62, { h: 0.4 });
    q.push().ry(PI);
    paper.pic(q, 'class', 0, 0, 0.012, 0.62, { h: 0.4 });
    q.use(paneM(), '#a8b8b8');
    q.pic(0, 0, 0.018, 0.62, 0.4);
    q.pop();
    q.use(chromeM(), '#8a8a7c');
    q.tube(
      [
        [-0.2, 0.13, 0.008],
        [0, 0.3, 0.004],
        [0.2, 0.13, 0.008],
      ],
      0.002,
      4,
    );
  });
  ph.add(pf);
  /** turned to the wall (k 0) or not (k 1) */
  O.photo = mover(
    w,
    (k) => {
      pf.rotation.y = PI * k;
      pf.position.z = 0.02 + 0.3 * Math.sin(PI * k);
    },
    { v: 3 },
  );
  O.photoAt = V(9.0, 1.62, -4.4);
  on(b, 9.11, 1.62, -2.95, -PI / 2, () => {
    b.use(woodM(), '#3a2418');
    b.box(0, -0.21, 0.006, 0.66, 0.42, 0.02);
    paper.pic(b, 'crew51', 0, 0, 0.0175, 0.62);
  });
  N.files(w, [8.78, 0, -6.35, -PI / 2], 3, 1.34, '#6a7466');
  N.books(b, 8.75, 1.34, -6.2, 4, 9);
  /* here, and where his letters go. One of them has stopped */
  on(b, 6.5, 2.3, -1.485, PI, () => {
    dials.clock(b, 0.42, 0, 0, 0.17);
    dials.clock(b, -0.42, 0, 0, 0.17, 15120);
    paper.pic(b, 'here', 0.42, -0.24, 0.008, 0.24);
    paper.pic(b, 'wash', -0.42, -0.24, 0.008, 0.3);
  });
  O.clocks = V(6.5, 2.2, -1.6);
  /* a screen to dress behind, a coat, an umbrella. In here */
  for (let i = 0; i < 3; i++) {
    b.push()
      .t(7.72 + i * 0.47, 0, -2.72 + (i % 2) * 0.12)
      .ry(i % 2 ? 0.28 : -0.28);
    b.use(woodM(), '#5c3a22');
    for (const s of [1, -1]) b.box(s * 0.225, 0, 0, 0.03, 1.62, 0.025);
    for (const y of [0.12, 1.58]) b.box(0, y, 0, 0.45, 0.03, 0.022);
    b.use(clothM(), '#8a8a6a');
    b.box(0, 0.15, 0, 0.42, 1.43, 0.006);
    b.pop();
  }
  w.phys.box(8.2, -2.68, 1.4, 0.14, 0, 1.6);
  hide(w, 8.6, -2.25, PI + 0.6, true, 'behind', { eye: V(8.75, 1.02, -2.1) });
  b.use(woodM(), '#4a3020');
  b.cyl(7.45, 0, -1.8, 0.16, 0.13, 0.03, 12);
  b.cyl(7.45, 0.02, -1.8, 0.018, 0.018, 1.75, 8);
  for (let i = 0; i < 4; i++) b.bar(7.45, 1.66, -1.8, 7.45 + Math.sin(i * 1.57) * 0.12, 1.74, -1.8 + Math.cos(i * 1.57) * 0.12, 0.009, 5);
  b.push().t(7.45, 1.7, -1.92).ry(PI);
  Q.jacket(b, '#4a463c', { L: 0.98, thin: 1.05, hanger: false, zip: false });
  b.pop();
  b.use(clothM(), '#3a3630');
  b.cyl(7.52, 1.76, -1.74, 0.16, 0.16, 0.012, 16);
  b.cyl(7.52, 1.77, -1.74, 0.1, 0.085, 0.1, 14);
  b.use(darkM(), '#1c1a1c');
  b.cyl(7.27, 0.03, -1.72, 0.012, 0.034, 0.72, 8);
  b.tube(
    [
      [7.27, 0.75, -1.72],
      [7.27, 0.86, -1.72],
      [7.3, 0.9, -1.72],
      [7.33, 0.86, -1.72],
    ],
    0.009,
    5,
  );
  Q.wallSwitch(b, 2.2, 1.25, -1.49, true);
  /* ---- the plate behind the cabinets. Its bolt is on this side */
  O.hatchCol = w.phys.box(8.1, -7.4, 0.9, 0.16, 0, 1.95);
  const pl = part(
    w,
    7.66,
    0.02,
    -7.34,
    (q) => {
      q.use(wornM(), '#7a6a52');
      q.box(0.44, 0, 0, 0.88, 1.92, 0.03);
      q.col('#6a5a44');
      for (const y of [0.15, 0.9, 1.7]) q.box(0.44, y, 0.02, 0.84, 0.06, 0.014);
      q.use(chromeM(), '#a8a08a');
      q.bar(0.7, 1.05, 0.035, 0.92, 1.05, 0.035, 0.014, 7);
      q.box(0.76, 1.02, 0.03, 0.03, 0.07, 0.02);
    },
    true,
  );
  O.hatch = mover(w, (k) => (pl.rotation.y = -1.7 * k), { v: 3.5, col: O.hatchCol });
  O.hatchAt = V(8.1, 1.1, -7.2);
  O.pictureLamp = w.light(6.0, 1.78, -6.95, '#ffc88a', 4.5, 3.6, { tag: 'office' });
  {
    const q = new Builder();
    q.use(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd8a0').multiplyScalar(2.2) }));
    q.box(6.0, 2.34, -7.14, 0.7, 0.012, 0.03);
    O.pictureLamp.mesh = q.build(w.scene).children as THREE.Mesh[];
    b.use(chromeM(), '#b8964a');
    b.box(6.0, 2.352, -7.14, 0.76, 0.035, 0.07, { r: 0.012 });
    b.bar(6.0, 2.36, -7.14, 6.0, 2.33, -7.32, 0.008, 5);
  }
  /* a lamp from a sitting room, in the corner nobody sees from the corridor */
  O.floorLamp = clothLamp(w, [1.12, 0, -1.98, 0.4], 'floor', { i: 7.5, r: 7, c: '#ffc07a', tag: 'office' });
  plan.key('office', [6.9, 2.5, -3.5], [5.8, 0.2, -4.9], '#ffc88a', 26, 1.22, 8.5, { l: O.lamp });
}
/** a tin with a label */
const can = (b: Builder, paper: Ctx['paper'], x: number, y: number, z: number) => {
  b.use(chromeM(), '#b8b8ac');
  b.cyl(x, y, z, 0.036, 0.036, 0.1, 12);
  const u = paper.at.soup.u,
    c = b.cast;
  b.cast = false;
  b.use(paper.m, '#ffffff');
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = -PI / 2 + (i / n) * PI,
      e = -PI / 2 + ((i + 1) / n) * PI,
      R = 0.0366,
      q = (t: number) => u[0] + (u[2] - u[0]) * t;
    b.quad(
      [x + Math.sin(a) * R, y + 0.008, z + Math.cos(a) * R],
      [x + Math.sin(e) * R, y + 0.008, z + Math.cos(e) * R],
      [x + Math.sin(e) * R, y + 0.092, z + Math.cos(e) * R],
      [x + Math.sin(a) * R, y + 0.092, z + Math.cos(a) * R],
      [q(i / n), u[1], q((i + 1) / n), u[1], q((i + 1) / n), u[3], q(i / n), u[3]],
    );
  }
  b.cast = c;
};
// ---------------------------------------------------------------- from his room to theirs, behind the wall
export function duct({ w, b, leds, paper }: Ctx) {
  b.use(softM(), '#c8bfa4');
  b.tube(
    [
      [7.55, 1.75, -8.52],
      [12.35, 1.75, -8.52],
    ],
    0.16,
    10,
    false,
  );
  b.use(wornM(), '#8a5236');
  b.tube(
    [
      [7.55, 1.3, -8.62],
      [12.35, 1.3, -8.62],
    ],
    0.075,
    8,
    false,
  );
  b.use(metalM(), '#4f7a72');
  b.tube(
    [
      [7.55, 0.95, -8.6],
      [10.4, 0.95, -8.6],
      [10.4, 0.0, -8.6],
    ],
    0.09,
    8,
    false,
  );
  b.use(chromeM(), '#a8a08a');
  for (let i = 0; i < 6; i++) b.box(7.9 + i * 0.85, 1.58, -8.52, 0.02, 0.34, 0.345);
  b.push().t(9.9, 1.35, -7.525).ry(PI);
  paper.pic(b, 'worst', 0, 0, 0.004, 0.42);
  b.pop();
  leds.put(b, 10.2, 1.95, -8.744, 0.05, 0.05, '#ff5a3a', 2, { g: 0 });
  w.light(9.8, 1.7, -8.0, '#ffa070', 4.5, 5, { tag: 'cable' });
  Q.wasteBin(b, 12.1, 0, -8.5, '#6a5a44', 1);
}
// ---------------------------------------------------------------- the mess: they were here a minute ago
export function mess(C: Ctx) {
  const { w, b, O, leds, paper, plan } = C;
  O.d4 = leaf(w, 13, 0, -1.4, 0, { w: 1.06, col: '#8a7a58', steel: true, pane: [1.3, 1.78, 0.32], dir: 1, use: true }).snap(1.52);
  flag(C, 'sMess', 13.75, 2.28, -1);
  /* a hand nobody finished */
  const tx = 14.5,
    tz = -4.45;
  N.table(w, [tx, 0, tz, 0.0], 1.25, 0.95, 0.74, '#a87a4a');
  N.chair(w, [tx - 0.1, 0, tz + 0.86, PI + 0.25], '#8a6038');
  N.chair(w, [tx + 0.12, 0, tz - 0.92, 0.3], '#8a6038');
  Q.foldChair(b, tx + 1.02, 0, tz - 0.05, -PI / 2 - 0.5, '#6a746a');
  const y = 0.742;
  for (let i = 0; i < 5; i++)
    paper.flat(b, 'c' + i, tx - 0.32 + i * 0.043, y + i * 0.0007, tz + 0.3 - Math.abs(i - 2) * 0.006, 0.24 - i * 0.12, 0.062);
  for (let i = 0; i < 4; i++) paper.flat(b, 'cb', tx + 0.05 + i * 0.035, y + i * 0.0007, tz - 0.27, PI - 0.2 + i * 0.14, 0.062);
  for (let i = 0; i < 6; i++) paper.flat(b, 'cb', tx + 0.02 + (i % 3) * 0.002, y + i * 0.0012, tz + 0.03, 0.04 * (i % 4), 0.062);
  paper.flat(b, 'c1', tx - 0.1, y, tz + 0.02, 0.5, 0.062);
  paper.flat(b, 'c3', tx - 0.12, y + 0.0008, tz + 0.03, -0.2, 0.062);
  const r = rng(4);
  b.use(woodM(), '#e0c890');
  for (let i = 0; i < 26; i++) {
    const own = i < 19;
    b.push()
      .t(own ? tx + 0.38 + r.r(-0.05, 0.05) : tx - 0.45 + r.r(-0.03, 0.03), y, own ? tz - 0.22 + r.r(-0.04, 0.04) : tz + 0.2 + r.r(-0.03, 0.03))
      .ry(r() * PI);
    b.box(0, 0.001 + (i % 4) * 0.002, 0, 0.06, 0.0018, 0.0018);
    b.pop();
  }
  Q.mug(b, tx - 0.48, y, tz + 0.02, '#e8e0cc', { full: true, yaw: 1 });
  Q.mug(b, tx + 0.46, y, tz + 0.05, '#4f7a72', { full: true, yaw: 2 });
  Q.pasty(b, tx + 0.36, y, tz + 0.27, 1.2, true);
  O.table = V(tx, 0.85, tz);
  on(b, 15.35, 1.62, -1.49, PI, () => {
    paper.pic(b, 'score', 0, 0, 0.006, 0.34, { rz: 0.02, curl: 0.02 });
    b.use(paintM(), '#d8a83a');
    b.box(0.2, -0.24, 0.012, 0.008, 0.15, 0.008);
  });
  O.score = V(15.35, 1.62, -1.6);
  /* a counter: coffee on the honor system */
  N.cabinet(w, [13.85, 0, -7.06, 0], 2.5, { sink: 0.62, col: '#94a48c', top: '#c0a878', upper: true });
  b.push().t(13.0, 0.9, -7.06);
  b.use(chromeM(), '#b8b4a4');
  b.box(0, 0, -0.06, 0.3, 0.04, 0.26, { r: 0.008 });
  b.box(0, 0.04, -0.16, 0.28, 0.34, 0.1, { r: 0.008 });
  b.box(0, 0.32, -0.04, 0.29, 0.09, 0.27, { r: 0.01 });
  b.use(darkM(), '#2a1608');
  b.cyl(0, 0.045, 0.0, 0.07, 0.07, 0.07, 14);
  b.use(paneM(), '#c8d8d8');
  b.lathe(
    0,
    0.045,
    0,
    [
      [0.074, 0],
      [0.078, 0.08],
      [0.05, 0.15],
      [0.056, 0.17],
    ],
    14,
  );
  leds.put(b, 0.1, 0.36, 0.096, 0.02, 0.012, '#ff5a2a', 2.6, { g: 9 });
  b.pop();
  O.coffee = V(13.0, 1.15, -6.95);
  on(b, 12.62, 1.2, -7.31, 0, () => paper.pic(b, 'coffee', 0, 0, 0.006, 0.24, { rz: 0.03 }));
  for (let i = 0; i < 5; i++)
    Q.mug(b, 13.35 + i * 0.11, 0.9, -7.2 + (i % 2) * 0.06, ['#e8e0cc', '#c88a5a', '#7a9aa8', '#e8e0cc', '#a83a2c'][i], { full: false, yaw: i });
  N.plate(b, 14.95, 0.905, -7.05);
  N.plate(b, 14.95, 0.92, -7.05, '#d8e0d4');
  N.stove(w, [15.55, 0, -7.06, 0]);
  N.fridge(w, [16.85, 0, -6.98, 0], '#c8b46a');
  b.push().t(16.85, 0, -6.98);
  paper.pic(b, 'fn0', 0.04, 1.44, 0.342, 0.3, { rz: -0.03, curl: 0.015 });
  paper.pic(b, 'fn1', 0.1, 1.28, 0.343, 0.2, { rz: 0.06, curl: 0.012 });
  paper.pic(b, 'fn2', -0.06, 1.05, 0.342, 0.24, { rz: -0.05, curl: 0.012 });
  b.pop();
  O.fridge = V(16.85, 1.3, -6.6);
  /* pop, for the machine that never came */
  for (let i = 0; i < 6; i++) {
    b.push()
      .t(16.72 + (i % 2) * 0.06, Math.floor(i / 2) * 0.245, -4.95 + (i % 2) * 0.5)
      .ry(i * 0.05);
    b.use(woodM(), ['#a8402c', '#c8a05a', '#3f6a5a', '#a8402c', '#c8a05a', '#3f6a5a'][i]);
    for (const s of [1, -1]) {
      b.box(0, 0, s * 0.215, 0.62, 0.24, 0.018);
      b.box(s * 0.3, 0, 0, 0.018, 0.24, 0.43);
    }
    b.box(0, 0, 0, 0.6, 0.015, 0.42);
    if (i > 3) Q.bottles(b, -0.2, 0.01, i === 4 ? 0.1 : -0.05, 5);
    b.pop();
  }
  w.phys.box(16.75, -4.7, 0.72, 1.0, 0, 0.74, 0, { nocam: true });
  hide(w, 16.4, -5.6, 0, true, 'behind', { eye: V(16.7, 0.86, -5.75) });
  N.couch(w, [16.86, 0, -3.05, -PI / 2], 1.9, '#7a4a38');
  b.use(clothM(), '#5a7a8a');
  b.push().t(16.9, 0.5, -3.55).ry(0.3);
  b.box(0, 0, 0, 0.42, 0.06, 0.5, { r: 0.025 });
  b.pop();
  N.books(b, 16.65, 0.5, -2.7, 2, 14);
  /* darts. Mondays are easy to hit */
  on(b, 11.09, 1.73, -3.0, PI / 2, () => {
    b.use(paintM(), '#4a3a28');
    b.box(0, -0.36, 0.008, 0.72, 0.72, 0.012);
    b.use(darkM(), '#23211d');
    b.push()
      .t(0, 0, 0.012)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.235, 0.235, 0.03, 28);
    b.pop();
    const u = paper.at.dart.u,
      c = b.cast;
    b.cast = false;
    b.use(paper.m, '#ffffff');
    const m = b.v(0, 0, 0.044, 0, 0, 1, (u[0] + u[2]) / 2, (u[1] + u[3]) / 2);
    let p = -1;
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * TAU,
        s = Math.sin(a),
        k = Math.cos(a),
        j = b.v(s * 0.225, k * 0.225, 0.044, 0, 0, 1, u[0] + (u[2] - u[0]) * (0.5 + s * 0.49), u[1] + (u[3] - u[1]) * (0.5 + k * 0.49));
      if (i) b.tri(m, j, p);
      p = j;
    }
    b.cast = c;
    for (const [x, q, k] of [
      [0.012, 0.01, '#c8402c'],
      [0.03, -0.012, '#c8402c'],
      [-0.29, 0.31, '#2f5a8a'],
    ] as [number, number, string][]) {
      b.use(chromeM(), '#c8a458');
      b.bar(x, q, 0.04, x + 0.004, q + 0.004, 0.11, 0.004, 5);
      b.use(paintM(), k);
      b.box(x + 0.006, q - 0.012, 0.125, 0.002, 0.034, 0.04);
      b.box(x + 0.006, q + 0.004, 0.125, 0.034, 0.002, 0.04);
    }
    b.use(darkM(), '#23201a');
    for (let i = 0; i < 34; i++) {
      const a = r() * TAU,
        q = r.r(0.25, 0.42);
      if (Math.abs(Math.sin(a) * q) < 0.35 && Math.abs(Math.cos(a) * q) < 0.34) b.box(Math.sin(a) * q, Math.cos(a) * q, 0.0145, 0.005, 0.005, 0.001);
    }
  });
  O.darts = V(11.3, 1.7, -3.0);
  /* a sideboard with the radio on it */
  N.dresser(w, [11.34, 0, -5.05, PI / 2], 1.1, 2, '#8a6038', 0.82);
  Q.radio(b, 11.34, 0.82, -5.2, PI / 2 - 0.15, leds, 9, '#a8583a');
  O.radio = V(11.4, 0.98, -5.2);
  b.push()
    .t(11.47, 0.82, -4.93)
    .ry(PI / 2);
  b.push().rx(-0.35);
  paper.pic(b, 'thirteen', 0, 0.045, 0, 0.2);
  b.pop();
  b.pop();
  b.use(mat('kraft'), '#ffffff');
  b.box(11.32, 0.82, -4.62, 0.3, 0.16, 0.24);
  b.push()
    .t(11.475, 0.9, -4.62)
    .ry(PI / 2);
  paper.pic(b, 'lost', 0, 0, 0, 0.2);
  b.pop();
  b.use(clothM(), '#a83a2c');
  b.box(11.32, 0.97, -4.62, 0.13, 0.05, 0.1, { r: 0.02 });
  /* two coats that go together, and are never on time */
  b.use(woodM(), '#6a4a2c');
  b.box(12.0, 1.72, -1.5, 0.9, 0.08, 0.02);
  for (const [x, c] of [
    [11.8, '#23303c'],
    [12.18, '#23303c'],
  ] as [number, string][]) {
    b.push().t(x, 1.74, -1.62).ry(PI);
    Q.jacket(b, c, { L: 0.62, W: 0.86, trim: '#1c2630', thin: 1, zip: false });
    b.pop();
    b.use(clothM(), '#e8e4d8');
    b.cyl(x, 1.79, -1.6, 0.105, 0.115, 0.06, 14);
    b.sphere(x, 1.85, -1.6, 0.1, 0.03, 0.1, 12, 5);
  }
  Q.wallSwitch(b, 13.85, 1.25, -1.49, true);
  O.messLamp = jars(w, [[tx, H, tz]], { rod: 0.95, tag: 'mess', i: 11, r: 6.5, c: '#ffca82', k: 3, shade: '#8a3a2c' })[0];
  leds.set(9, 1);
  w.light(13.6, 1.4, -6.8, '#ffd8a0', 3.5, 3, { tag: 'mess' });
  plan.key('mess', [tx, 2.0, tz], [tx, 0, tz + 0.05], '#ffca82', 17, 1.22, 7, { l: O.messLamp });
}
// ---------------------------------------------------------------- mops
export function closet({ w, b, O, paper }: Ctx) {
  b.push().t(19.75, 0, -3.0);
  const ys = shelving(b, 1.05, 1.9, 3, 0.3, '#7a7462', { steel: true, back: false });
  const r = rng(3);
  ys.forEach((y, i) => {
    for (let k = 0; k < 5; k++) {
      const c = r.pick(['#5a7f8a', '#c8a03a', '#a83a2c', '#e4dcc8', '#4f7a58']);
      b.use(paintM(), c);
      if ((i + k) % 3 === 0) b.box(-0.4 + k * 0.2, y, 0, 0.15, r.r(0.12, 0.22), 0.18, { r: 0.008 });
      else b.cyl(-0.4 + k * 0.2, y, 0, 0.055, 0.055, r.r(0.14, 0.24), 12);
    }
  });
  b.pop();
  for (let i = 0; i < 3; i++) {
    b.push()
      .t(17.68 + i * 0.05, 0, -2.95 + i * 0.32)
      .ry(PI / 2 + 0.1 * i);
    b.push().rx(-0.13);
    b.use(woodM(), ['#c89a5a', '#7a9aa8', '#c89a5a'][i]);
    b.cyl(0, 0.12, 0, 0.012, 0.012, 1.3, 7);
    b.use(clothM(), '#c8c0a8');
    b.sphere(0, 0.09, 0.02, 0.13, 0.09, 0.1, 10, 6);
    b.pop();
    b.pop();
  }
  Q.bucket(b, 18.1, 0, -2.88, '#8a9290');
  /* a crate to sit on, a crossword, and a nail with a lamp: this place is taken on Thursdays */
  b.push().t(18.85, 0, -2.86);
  b.use(woodM(), '#a8784a');
  b.box(0, 0, 0, 0.42, 0.38, 0.34);
  b.use(clothM(), '#7a3a34');
  b.box(0, 0.38, 0, 0.4, 0.05, 0.32, { r: 0.02 });
  b.pop();
  b.push().t(18.86, 1.12, -3.115);
  paper.pic(b, 'cross', 0, 0, 0.005, 0.2, { rz: 0.04, curl: 0.02 });
  b.pop();
  O.d5.snap(1.3);
  /* a bulb on a cord. Whoever comes here comes to be left alone, so it is off */
  O.mopLamp = N.lamp(w, [18.45, 3, -2.15, 0], 'bare', { i: 7, r: 3.6, drop: 0.75, tag: 'mop', c: '#ffcb8a', on: false });
  b.use(clothM(), '#e8dcc0');
  b.bar(18.53, 2.2, -2.15, 18.53, 1.62, -2.15, 0.0025, 4);
  b.use(paintM(), '#c8402c');
  b.sphere(18.53, 1.61, -2.15, 0.011, 0.014, 0.011, 8, 6);
  O.mopCord = V(18.53, 1.62, -2.15);
  const box = {
    open: (k: number) => (k > 0.02 ? O.d5.open(k * 1.4) : O.d5.close()),
    get k() {
      return O.d5.t / 1.4;
    },
  };
  hide(w, 18.75, -2.3, 0, false, 'in', { eye: V(18.6, 1.22, -2.35), box, slit: 0.1 });
  O.closet = V(18.6, 1.1, -2.4);
}
