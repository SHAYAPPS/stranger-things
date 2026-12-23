// The last evening of 1951: everything a town owns, tied on.
import * as THREE from 'three';
import type { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import * as N from '../../kit/int';
import { lerp, PI, rng, TAU } from '../../core/util';
import { type Town, matt, shiny, iron, wood, brass, cloth, paint_ } from './common';
import { pic } from './art';
import { halo } from '../../gfx/fx';
const tyre = (b: Builder, x: number, y: number, z: number, r: number, w = 0.2) => {
  b.push()
    .t(x, y, z)
    .rz(-PI / 2);
  b.use(matt(), '#1c1a18');
  b.cyl(0, -w / 2, 0, r, r, w, 18);
  b.use(shiny(), '#c8b896');
  b.cyl(0, -w / 2 - 0.012, 0, r * 0.52, r * 0.52, w + 0.024, 12);
  b.pop();
};
/** a wooden wheel with spokes */
export const spoked = (b: Builder, x: number, y: number, z: number, r: number, col = '#7a5434') => {
  b.push()
    .t(x, y, z)
    .ry(PI / 2);
  b.use(wood(), col);
  const p: number[][] = [];
  for (let i = 0; i <= 20; i++) p.push([Math.sin((i / 20) * TAU) * r, Math.cos((i / 20) * TAU) * r, 0]);
  b.tube(p, 0.035, 5, false);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI;
    b.bar(Math.sin(a) * r, Math.cos(a) * r, 0, -Math.sin(a) * r, -Math.cos(a) * r, 0, 0.018, 4);
  }
  b.push().rx(PI / 2);
  b.cyl(0, -0.1, 0, 0.07, 0.07, 0.2, 10);
  b.pop();
  b.pop();
};
/** one thing out of somebody's house, standing on y = 0, about its own size */
export function thing(b: Builder, k: string, x: number, y: number, z: number, yaw = 0, tip = 0, c = '#8a5a34') {
  b.push().t(x, y, z).ry(yaw);
  if (tip) b.rz(tip);
  const W = wood();
  if (k === 'dresser') {
    b.use(W, c);
    b.box(0, 0.08, 0, 1, 0.82, 0.46);
    b.box(0, 0.9, 0, 1.06, 0.04, 0.5);
    b.col('#5a3822');
    for (let i = 0; i < 3; i++) b.box(0, 0.14 + i * 0.25, 0.235, 0.9, 0.22, 0.015);
    b.col(c);
    b.box(-0.36, 0.94, -0.18, 0.05, 0.72, 0.05);
    b.box(0.36, 0.94, -0.18, 0.05, 0.72, 0.05);
    b.use(shiny(), '#d8c8a8');
    b.box(0, 0.98, -0.18, 0.66, 0.66, 0.03);
    b.use(brass(), '#c8a45a');
    for (let i = 0; i < 3; i++) for (const s of [1, -1]) b.sphere(s * 0.26, 0.25 + i * 0.25, 0.26, 0.022, 0.022, 0.022, 6, 4);
  } else if (k === 'chair') {
    b.use(W, c);
    b.box(0, 0.44, 0, 0.42, 0.035, 0.4);
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.bar(sx * 0.19, 0, sz * 0.18, sx * 0.17, 0.45, sz * 0.17, 0.017, 5);
    for (const sx of [1, -1]) b.bar(sx * 0.17, 0.45, -0.18, sx * 0.19, 0.95, -0.25, 0.016, 5);
    for (const h of [0.62, 0.76, 0.9]) b.box(0, h, -0.2 - (h - 0.45) * 0.14, 0.36, 0.05, 0.018);
  } else if (k === 'mattress') {
    b.use(mat('stripes'), c);
    b.box(0, 0, 0, 1.35, 0.2, 1.85, { r: 0.08 });
  } else if (k === 'roll') {
    b.use(matt(), c);
    b.push().rx(PI / 2);
    b.cyl(0, -0.95, 0, 0.17, 0.17, 1.9, 12);
    b.pop();
    // the end of a rug: one long edge, going in
    b.use(matt(), new THREE.Color(c).lerp(new THREE.Color('#8a7a60'), 0.7).getStyle());
    for (const s of [0.952, -0.952])
      b.tube(
        Array.from({ length: 26 }, (_, i) => {
          const a = i * 0.72 * Math.sign(s),
            R = 0.152 - 0.0055 * i;
          return [R * Math.cos(a), R * Math.sin(a), s];
        }),
        0.009,
        3,
      );
  } else if (k === 'trunk') {
    b.use(W, c);
    b.box(0, 0, 0, 0.92, 0.42, 0.5);
    b.surf(1, 8, (u, v) => [(u - 0.5) * 0.92, 0.42 + Math.sin(v * PI) * 0.13, -Math.cos(v * PI) * 0.25], { flip: true });
    b.use(brass(), '#a88a4a');
    for (const s of [-0.34, 0, 0.34]) b.box(s, 0, 0, 0.05, 0.44, 0.52);
  } else if (k === 'cage') {
    // the bird sits beside the driver. this is only its house
    b.use(brass(), '#d8b868');
    b.cyl(0, 0, 0, 0.17, 0.17, 0.03, 14);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        p: number[][] = [];
      for (let j = 0; j <= 5; j++) {
        const t = (j / 5) * PI * 0.5;
        p.push([Math.sin(a) * 0.16 * Math.cos(t), 0.26 + Math.sin(t) * 0.16, Math.cos(a) * 0.16 * Math.cos(t)]);
      }
      b.bar(Math.sin(a) * 0.16, 0.02, Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0.27, Math.cos(a) * 0.16, 0.0035, 3);
      b.tube(p, 0.0035, 3, false);
    }
    b.sphere(0, 0.45, 0, 0.02, 0.03, 0.02, 6, 4);
    b.bar(-0.1, 0.16, 0, 0.1, 0.16, 0, 0.006, 4);
  } else if (k === 'clock') {
    b.use(W, c);
    b.box(0, 0, 0, 0.44, 0.3, 0.3);
    b.box(0, 0.3, 0, 0.34, 1.1, 0.24);
    b.box(0, 1.4, 0, 0.46, 0.46, 0.3);
    b.prism(
      [
        [-0.23, 1.86],
        [0.23, 1.86],
        [0, 2.06],
      ],
      -0.13,
      0.13,
    );
    pic(b, 'dial', 0, 1.64, 0.153, 0.34, 0.34);
  } else if (k === 'lamp') {
    b.use(brass(), '#c8a45a');
    b.cyl(0, 0, 0, 0.13, 0.04, 0.05, 12);
    b.cyl(0, 0.05, 0, 0.014, 0.014, 1.25, 6);
    b.use(matt(), c);
    b.lathe(
      0,
      1.2,
      0,
      [
        [0.24, 0],
        [0.2, 0.12],
        [0.1, 0.27],
      ],
      14,
    );
  } else if (k === 'tub') {
    b.use(iron(), '#c8ccc4');
    b.lathe(
      0,
      0,
      0,
      [
        [0.001, 0.01],
        [0.27, 0.01],
        [0.33, 0.3],
        [0.35, 0.3],
        [0.29, 0],
        [0.001, 0],
      ].reverse(),
      18,
    );
  } else if (k === 'stove') {
    b.use(iron(), '#3a3834');
    b.box(0, 0.16, 0, 0.8, 0.6, 0.58);
    b.box(0, 0.76, 0, 0.9, 0.05, 0.66);
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * 0.34, 0, sz * 0.24, 0.05, 0.17, 0.05);
    b.use(shiny(), '#d8d4c4');
    b.box(-0.12, 0.28, 0.295, 0.42, 0.34, 0.01);
  } else if (k === 'piano') {
    b.use(mat('wood', { rough: 0.45 }), c);
    b.box(0, 0.05, 0, 1.46, 1.16, 0.34);
    b.box(0, 0.6, 0.27, 1.46, 0.14, 0.34);
    b.box(0, 1.21, 0, 1.5, 0.04, 0.38);
    for (const s of [1, -1]) b.box(s * 0.68, 0, 0.36, 0.08, 0.6, 0.1);
    b.use(shiny(), '#f2ead6');
    b.box(0, 0.742, 0.3, 1.24, 0.016, 0.2);
    b.use(matt(), '#1a1614');
    for (let i = 0; i < 25; i++) if (![2, 6].includes(i % 7)) b.box(-0.58 + i * 0.048, 0.75, 0.25, 0.02, 0.018, 0.11);
    pic(b, 'sheetmusic', 0, 0.96, 0.176, 0.3, 0.25);
  } else if (k === 'bed') {
    // an iron bedstead, taken apart
    b.use(iron(), c);
    for (const s of [0, 0.12]) {
      b.bar(-0.6, 0, s, -0.6, 1.05, s, 0.018, 6);
      b.bar(0.6, 0, s, 0.6, 1.05, s, 0.018, 6);
      for (const h of [0.35, 0.98]) b.bar(-0.6, h, s, 0.6, h, s, 0.013, 5);
      for (let i = 1; i < 7; i++) b.bar(-0.6 + i * 0.171, 0.35, s, -0.6 + i * 0.171, 0.98, s, 0.007, 4);
    }
  } else if (k === 'sled') {
    b.use(W, '#b8432c');
    for (const s of [-0.13, 0, 0.13]) b.box(s, 0.14, 0, 0.1, 0.015, 1);
    b.use(iron(), '#888');
    for (const s of [1, -1])
      b.tube(
        [
          [s * 0.18, 0.13, 0.52],
          [s * 0.18, 0.03, 0.42],
          [s * 0.18, 0, 0.2],
          [s * 0.18, 0, -0.5],
        ],
        0.012,
        5,
      );
  } else if (k === 'basket') {
    b.use(matt(), '#c8a468');
    b.lathe(
      0,
      0,
      0,
      [
        [0.001, 0.012],
        [0.19, 0.012],
        [0.25, 0.26],
        [0.27, 0.26],
        [0.21, 0],
        [0.001, 0],
      ].reverse(),
      14,
    );
    b.use(cloth(), c);
    b.sphere(0, 0.25, 0, 0.23, 0.12, 0.23, 12, 6);
  } else if (k === 'table') {
    b.use(W, c);
    b.box(0, 0, 0, 1.2, 0.04, 0.8);
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.bar(sx * 0.52, 0.04, sz * 0.32, sx * 0.5, 0.74, sz * 0.3, 0.026, 6);
  } else if (k === 'rocker') {
    thing(b, 'chair', 0, 0.07, 0, 0, 0, c);
    b.use(W, c);
    for (const s of [1, -1])
      b.tube(
        [
          [s * 0.19, 0.1, 0.42],
          [s * 0.19, 0.03, 0.2],
          [s * 0.19, 0.03, -0.2],
          [s * 0.19, 0.1, -0.46],
        ],
        0.015,
        5,
      );
  }
  b.pop();
}
/** what goes on a bed two metres wide and L long, and how it is roped down. Every load has one thing on it that says whose it is */
export function load(b: Builder, seed: number, L: number, W = 1.8) {
  const r = rng(seed * 19 + 4),
    wd = ['#8a5a34', '#7a4a2c', '#a8784a', '#6a4430', '#94653c'],
    cl = ['#a83a2c', '#2f5a6a', '#c8a45a', '#5a6a44', '#7a4a5a', '#d8c8a4'],
    h = L / 2;
  // heavy things first
  thing(b, 'dresser', -W * 0.2, 0, h - 0.4, 0.02, 0, r.pick(wd));
  thing(b, 'stove', W * 0.28, 0, h - 0.5, -0.05);
  thing(b, 'trunk', -W * 0.24, 0, h - 1.15, PI / 2 + 0.06, 0, r.pick(wd));
  thing(b, 'piano', W * 0.28, 0, h - 1.75, -PI / 2, 0, '#5a3424');
  N.crate(b, -W * 0.27, 0, h - 1.95, 0.1, 0.62, 0.46);
  N.crate(b, -W * 0.24, 0.46, h - 1.9, -0.2, 0.5, 0.36);
  if (L > 3.2) {
    thing(b, 'table', 0, 0.02, -h + 0.7, 0.04, 0, r.pick(wd));
    thing(b, 'tub', 0.1, 0.06, -h + 0.7, 0);
  }
  // then what gives way
  b.push()
    .t(-W * 0.1, 0.96, h - 1.05)
    .rx(-0.09)
    .rz(0.05);
  thing(b, 'mattress', 0, 0, 0, 0.05, 0, '#e8d8bc');
  thing(b, 'mattress', 0.06, 0.2, -0.05, -0.04, 0, '#c8d0cc');
  b.pop();
  // then what looks at the sky
  thing(b, 'chair', -0.35, 1.36, h - 0.75, 0.4, 0, r.pick(wd));
  b.push()
    .t(0.32, 1.86, h - 1.3)
    .rx(PI);
  thing(b, 'chair', 0, 0, 0, 0.6, 0, r.pick(wd));
  b.pop();
  thing(b, 'rocker', 0.1, 1.34, h - 1.75, PI - 0.3, 0, r.pick(wd));
  thing(b, 'roll', W * 0.42, 1.25, h - 1.0, 0.03, 0, r.pick(cl));
  thing(b, r.pick(['cage', 'basket']), -W * 0.36, 1.36, h - 1.7, 0, 0, r.pick(cl));
  b.push()
    .t(-W * 0.52, 0.05, h - 1.3)
    .ry(PI / 2)
    .rx(-0.06);
  thing(b, 'bed', 0, 0, 0, 0, 0, '#4a4640');
  b.pop();
  // rope over the top, tied by somebody who knows how
  b.use(mat(null, { rough: 1, key: 'rope' }), '#d8c498');
  for (const z of [h - 0.65, h - 1.5])
    b.tube(
      [
        [-W * 0.56, 0, z],
        [-W * 0.55, 1.0, z],
        [-W * 0.3, 1.5, z + 0.02],
        [0.1, 1.62, z],
        [W * 0.46, 1.4, z],
        [W * 0.55, 0.9, z],
        [W * 0.56, 0, z],
      ],
      0.012,
      5,
    );
}
/** a farm truck of the forties, stake sides, loaded. Stands on y = 0, nose to +z */
export function truck(T: Town, x: number, z: number, yaw: number, o: { col: string; seed: number; lights?: boolean; sign?: string }) {
  const { w, b } = T,
    y = w.phys.height(x, z),
    pt = mat('metal', { rough: 0.7, bump: 0.5, env: 1.1, key: 'oldpaint' }),
    gl = mat(null, { rough: 0.15, metal: 0.2, env: 1.4, key: 'oldglass' }),
    e = 0.4,
    pitch = Math.atan2(
      w.phys.height(x - Math.sin(yaw) * e, z - Math.cos(yaw) * e) - w.phys.height(x + Math.sin(yaw) * e, z + Math.cos(yaw) * e),
      2 * e,
    );
  b.push().t(x, y, z).ry(yaw).rx(pitch);
  b.use(iron(), '#2a2624');
  b.box(0, 0.42, -0.3, 0.8, 0.14, 5.2);
  // bonnet, cab, fenders
  b.use(pt, o.col);
  b.box(0, 0.62, 2.0, 0.92, 0.62, 1.15, { r: 0.18 });
  b.sphere(0, 1.08, 2.0, 0.4, 0.24, 0.62, 14, 8);
  b.box(0, 0.6, 0.95, 1.56, 0.72, 1.2, { r: 0.14 });
  b.box(0, 1.25, 0.88, 1.46, 0.72, 1.0, { r: 0.22 });
  for (const s of [1, -1]) {
    b.sphere(s * 0.72, 0.58, 2.0, 0.27, 0.46, 0.68, 14, 10);
    b.box(s * 0.78, 0.42, 0.95, 0.26, 0.06, 1.3, { r: 0.02 });
    b.sphere(s * 0.5, 1.02, 2.42, 0.13, 0.13, 0.18, 10, 8);
  }
  b.use(gl, '#1a1c1a');
  b.box(0, 1.42, 1.375, 1.16, 0.4, 0.03);
  for (const s of [1, -1]) b.box(s * 0.725, 1.42, 0.92, 0.03, 0.38, 0.56);
  b.use(shiny(), '#cfc6ae');
  for (let i = -4; i <= 4; i++) b.box(i * 0.075, 0.66, 2.575, 0.025, 0.5, 0.03);
  b.box(0, 0.42, 2.74, 1.7, 0.14, 0.07, { r: 0.03 });
  for (const s of [1, -1]) {
    b.use(shiny(), '#fff0cc');
    b.sphere(s * 0.5, 1.02, 2.57, 0.105, 0.105, 0.05, 12, 6);
    tyre(b, s * 0.76, 0.4, 2.0, 0.4);
    tyre(b, s * 0.78, 0.4, -1.75, 0.4);
    tyre(b, s * 0.56, 0.4, -1.75, 0.4);
  }
  // the bed
  b.use(mat('plank'), '#a88c68');
  b.box(0, 0.84, -1.55, 2.02, 0.08, 3.5);
  b.use(wood(), '#8a7050');
  for (const s of [1, -1]) {
    for (let i = 0; i < 4; i++) b.box(s * 1.0, 0.86, -3.2 + i * 1.1, 0.06, 0.82, 0.06);
    for (const h of [0.98, 1.24, 1.5]) b.box(s * 1.0, h, -1.55, 0.03, 0.12, 3.5);
  }
  for (const h of [0.98, 1.3]) b.box(0, h, 0.2, 2, 0.12, 0.03);
  b.push().t(0, 0.92, -1.55);
  load(b, o.seed, 3.4);
  b.pop();
  if (o.sign) pic(b, o.sign, 0, 0.94, -3.32, 0.9, 0.24);
  b.solid(0, -0.5, -0.3, 2.1, 3, 6);
  const hd = [b.world(0.5, 1.02, 2.66), b.world(-0.5, 1.02, 2.66)];
  b.pop();
  if (o.lights)
    for (const p of hd) {
      const h = halo('#ffe2a4', 1.5, 0.9);
      h.position.copy(p);
      w.scene.add(h);
    }
  return hd;
}
/** a hay wagon that has been to every barn dance since 1920 */
export function wagon(T: Town, x: number, z: number, yaw: number, seed: number) {
  const { w, b } = T,
    y = w.phys.height(x, z);
  b.push().t(x, y, z).ry(yaw);
  b.use(mat('plank'), '#9a7c58');
  b.box(0, 0.78, 0, 1.9, 0.07, 3.6);
  b.use(wood(), '#6a4c34');
  for (const s of [1, -1]) {
    b.box(s * 0.94, 0.84, 0, 0.05, 0.24, 3.6);
    b.box(s * 0.35, 0.62, 0, 0.1, 0.16, 3.4);
  }
  for (const q of [1.25, -1.25]) b.box(0, 0.5, q, 1.9, 0.12, 0.12);
  for (const s of [1, -1]) {
    spoked(b, s * 1.02, 0.5, 1.25, 0.48, '#a83a2c');
    spoked(b, s * 1.02, 0.56, -1.25, 0.54, '#a83a2c');
  }
  b.bar(0, 0.55, 1.4, 0, 0.18, 3.5, 0.045, 6);
  b.push().t(0, 0.86, 0);
  load(b, seed, 3.5, 1.7);
  b.pop();
  b.solid(0, 0, 0, 2, 2.4, 3.7);
  b.pop();
}
/** what is standing about on the last evening */
export function lastEvening(T: Town) {
  const { b, w } = T;
  truck(T, 2.3, -53.4, PI + 0.03, { col: '#4a6a5a', seed: 3, lights: true });
  truck(T, 2.45, -60.6, PI - 0.02, { col: '#8a3a2c', seed: 8 });
  truck(T, 2.3, -67.8, PI + 0.02, { col: '#3f5672', seed: 5 });
  truck(T, 2.4, -75, PI, { col: '#a88a4c', seed: 11 });
  truck(T, -2.5, -71.5, PI + 0.05, { col: '#5a4a44', seed: 14 });
  // two that are still being loaded, on the east side of the street
  wagon(T, 2.15, -19.6, PI + 0.06, 21);
  truck(T, 2.2, 3.2, PI - 0.04, { col: '#7a7048', seed: 27 });
  // on the grass by the Virtanens' gate: what did not fit
  for (const [k, x, z, a, c] of [
    ['clock', 6.3, -31.6, -PI / 2 - 0.2, '#6a4030'],
    ['chair', 6.5, -30.6, -1.2, '#a8784a'],
    ['basket', 6.1, -29.9, 0, '#a83a2c'],
    ['lamp', 6.6, -32.5, 0, '#c8a45a'],
    ['trunk', -6.4, -12.2, 0.3, '#5a4030'],
    ['cage', -6.4, -12.2, 0, '#d8b868'],
    ['chair', -6.3, -10.9, 1.9, '#7a4a2c'],
    ['chair', -6.4, -9.9, 1.6, '#7a4a2c'],
    ['sled', 6.4, 9.6, 0.6, '#a83a2c'],
    ['roll', -6.3, 13.6, 0.1, '#7a3a34'],
    ['tub', 6.4, 11.2, 0, ''],
  ] as [string, number, number, number, string][])
    thing(b, k, x, w.phys.height(x, z) + (k === 'cage' ? 0.55 : k === 'roll' ? 0.17 : 0), z, a, 0, c || undefined);
}
