// Walls, floors, stairs, roof, porch, the road and the lake: everything that is the same on every day.
import * as THREE from 'three';
import { C, noise2, PI, V } from '../../core/util';
import { E } from '../../core/engine';
import { mat, glow } from '../../gfx/materials';
import { lake } from '../../gfx/sky';
import { halo, motes, Moths } from '../../gfx/fx';
import { Flora } from '../../kit/flora';
import * as X from '../../kit/ext';
import * as N from '../../kit/int';
import { ch, gloss, pt, small, tin, wood } from '../../kit/base';
import { glowsOf } from '../../kit/glows';
import { lampFor } from '../../play/finds/lamp';
import type { LightDef, World } from '../../core/world';
import { Ctx, GY, H, U, UH } from './plan';
const SIDE = '#a9b8a8',
  TRIM = '#e8dcc0',
  HALL = '#e8c8a0';
const pane = (u: number, w = 1.25, cur?: string, y0 = 0.86, y1 = 2.12): N.Op => ({ u, w, k: 'win', y0, y1, cur });
/** the flowered paper at half its size. As big as it comes, every flower between its two leaves reads as a sign for a radio station */
const sprigs = () => Object.assign(mat('floral', { key: 'sprigs' }), { tile: 0.6 });
export function walls({ w }: Ctx) {
  const b = w.b,
    stripe = mat('stripes'),
    flor = sprigs(),
    pan = mat('panel'),
    sid = mat('siding'),
    pl = mat('plaster'),
    brd = mat('board', { bump: 0.35 }),
    out = { out: sid, oc: SIDE };
  // ---- floors downstairs: each room has its own, so that you know where you are without looking up
  N.floor(w, -5, -0.2, -0.9, 4.2, 0, mat('carpet', { bump: 0.45 }), '#a8845c');
  N.floor(w, -5, -4.2, -0.9, -0.2, 0, mat('lino'), '#d8c8a0');
  N.floor(w, -0.9, -4.2, 1.9, 4.2, 0, mat('parquet'), '#d8b890');
  N.floor(w, 1.9, 0.4, 5, 4.2, 0, mat('parquet'), '#c8a880');
  N.floor(w, 1.9, -4.2, 5, -1.7, 0, mat('lino'), '#a8bcb8');
  N.floor(w, 1.9, -1.7, 5, 0.4, 0, mat('plank'), '#b8a888');
  // ---- outer walls downstairs, one piece for every room
  N.wall(w, 5, 4.2, 1.9, 4.2, H, { in_: stripe, ic: '#c4ccb4', ...out, ops: [pane(1.6, 1.2)] });
  N.wall(w, 1.9, 4.2, -0.9, 4.2, H, { in_: stripe, ic: '#e0cc9c', ...out, trim: TRIM, ops: [{ u: 1.3, w: 0.94, k: 'door', y1: 2.08 }] });
  N.wall(w, -0.9, 4.2, -5, 4.2, H, { in_: stripe, ic: '#e0cc9c', ...out, trim: TRIM, ops: [pane(2.0, 2.1)] });
  N.curtains(b, -2.9, 0.86, 4.2 - 0.17, 2.1, 1.26, '#c87a3a', 0.24);
  N.curtains(b, 3.4, 0.86, 4.2 - 0.17, 1.2, 1.26, '#e4dcc4', 0.2);
  N.wall(w, -5, 4.2, -5, -0.2, H, { in_: stripe, ic: '#e0cc9c', ...out, ops: [pane(2.4, 1.2, '#c8a05a')] });
  N.wall(w, -5, -0.2, -5, -4.2, H, { in_: flor, ic: '#efe4c8', ...out, ops: [pane(1.55, 1.1, '#d8b85a')] });
  N.wall(w, -5, -4.2, -0.9, -4.2, H, { in_: flor, ic: '#efe4c8', ...out, ops: [pane(1.9, 1.1, '#d8b85a'), { u: 3.55, w: 0.86, k: 'door' }] });
  N.wall(w, -0.9, -4.2, 1.9, -4.2, H, { in_: pan, ic: HALL, ...out });
  N.wall(w, 1.9, -4.2, 5, -4.2, H, { in_: pl, ic: '#c4d4d0', ...out, rail: true, ops: [pane(1.35, 0.76, undefined, 1.3, 2.04)] });
  N.wall(w, 5, -4.2, 5, -1.7, H, { in_: pl, ic: '#c4d4d0', ...out, rail: true });
  N.wall(w, 5, -1.7, 5, 0.4, H, { in_: brd, ic: '#c8965c', ...out, base: null, ops: [pane(0.75, 0.5, undefined, 1.45, 1.9)] });
  N.wall(w, 5, 0.4, 5, 4.2, H, { in_: stripe, ic: '#c4ccb4', ...out, ops: [pane(1.9, 1.15, '#8a9a7a')] });
  // ---- inner walls downstairs
  N.wall(w, -5, -0.2, -0.9, -0.2, H, {
    crown: 'both',
    in_: stripe,
    ic: '#e0cc9c',
    out: flor,
    oc: '#efe4c8',
    ops: [{ u: 2.4, w: 1.7, k: 'arch', y1: 2.16 }],
  });
  N.wall(w, -0.9, 4.2, -0.9, -0.2, H, {
    crown: 'both',
    in_: pan,
    ic: HALL,
    out: stripe,
    oc: '#e0cc9c',
    ops: [{ u: 1.9, w: 1.7, k: 'arch', y1: 2.16 }],
  });
  N.wall(w, -0.9, -0.2, -0.9, -4.2, H, { crown: 'both', in_: pan, ic: HALL, out: flor, oc: '#efe4c8', ops: [{ u: 2.2, w: 0.92, k: 'door' }] });
  N.wall(w, 1.9, -4.2, 1.9, -1.7, H, { crown: 'both', in_: stripe, ic: '#d8ccac', out: pl, oc: '#c4d4d0', ops: [{ u: 0.9, w: 0.88, k: 'door' }] });
  N.wall(w, 1.9, -1.7, 1.9, 0.4, H, { in_: stripe, ic: '#d8ccac', out: brd, oc: '#c8965c' });
  N.wall(w, 1.9, 0.4, 1.9, 4.2, H, { crown: 'both', in_: stripe, ic: '#d8ccac', out: stripe, oc: '#c4ccb4', ops: [{ u: 2.7, w: 0.88, k: 'door' }] });
  N.wall(w, 1.9, 0.4, 5, 0.4, H, { in_: stripe, ic: '#c4ccb4', out: brd, oc: '#c8965c' });
  N.wall(w, 1.9, -1.7, 5, -1.7, H, { in_: brd, ic: '#c8965c', out: pl, oc: '#c4d4d0', ops: [{ u: 0.65, w: 0.72, k: 'door', y1: 1.96 }] });
  // ceilings, with a hole over the stairs
  for (const [a, c, e, f] of [
    [-5, -4.2, 1.0, 4.2],
    [1.9, -4.2, 5, -1.7],
    [1.9, 0.4, 5, 4.2],
    [1.0, 2.0, 1.9, 4.2],
    [1.0, -4.2, 1.9, -2.5],
  ])
    N.ceil(w, a, c, e, f, H, pl, '#f0e8d4');
  N.ceil(w, 1.9, -1.7, 5, 0.4, H - 0.12, brd, '#d0a068');
  b.use(pl, '#e8dcc4');
  /* the edge of the hole: two millimeters above the ceiling, or the two flicker */
  for (const [x, z, W, D] of [
    [0.98, -0.25, 0.04, 4.5],
    [1.88, -0.25, 0.04, 4.5],
    [1.45, 2.0, 0.9, 0.04],
    [1.45, -2.5, 0.9, 0.04],
  ])
    b.box(x, H + 0.002, z, W, U - H - 0.004, D);
  // ---- stairs, up towards the back. The ninth step creaks (see `life.ts`)
  {
    const n = 14,
      z0 = 2.0,
      z1 = -2.3;
    for (let i = 0; i < n; i++) {
      const z = z0 + ((z1 - z0) * (i + 0.5)) / n,
        y = ((i + 1) * U) / n;
      b.use(wood(), '#b8885a');
      b.box(1.45, y - 0.035, z, 0.88, 0.035, Math.abs(z1 - z0) / n + 0.03);
      b.use(pt(), TRIM);
      b.box(1.45, y - U / n, z + 0.15, 0.88, U / n - 0.03, 0.02);
      b.use(mat('carpet', { bump: 0.45 }), '#8a4a34');
      b.box(1.45, y, z, 0.5, 0.012, Math.abs(z1 - z0) / n + 0.02);
      if (i < 11) {
        b.use(pt(), TRIM);
        for (const q of [-0.08, 0.08]) b.cyl(1.03, y, z + q, 0.016, 0.016, 0.86, 7);
      }
    }
    b.use(wood({ rough: 0.42 }), '#8a5a34');
    b.bar(1.03, 0.98, z0 + 0.02, 1.03, 0.98 + U * 0.8, z0 + (z1 - z0) * 0.8, 0.032, 8);
    b.box(1.03, 0, z0 + 0.06, 0.1, 1.12, 0.1, { r: 0.01 });
    b.sphere(1.03, 1.16, z0 + 0.06, 0.06, 0.06, 0.06, 12, 8);
    w.phys.ramp(1.45, (z0 + z1) / 2, 0.9, z0 - z1, U, 0, 0);
    w.phys.box(1.0, (z0 + z1) / 2, 0.06, z0 - z1, 0, 1, 0, { nocam: true });
    b.use(pan, HALL);
    b.quad([1.02, 0, z0], [1.02, 0, z1], [1.02, U * 0.99, z1], [1.02, 0.02, z0]);
    b.quad([1.0, 0.02, z0], [1.0, U * 0.99, z1], [1.0, 0, z1], [1.0, 0, z0]);
    w.phys.box(1.45, -1.7, 0.9, 1.2, 0, 1.8);
    b.use(pan, HALL);
    b.box(1.45, 0, z1 + 0.02, 0.9, H, 0.04);
  }
  // ---- upstairs
  N.floor(w, -5, -4.2, -0.9, 4.2, U, mat('plank'), '#c8a47c');
  for (const [a, c, e, f] of [
    [-0.9, -4.2, 1.0, 4.2],
    [1.9, -4.2, 5, 4.2],
    [1.0, 2.0, 1.9, 4.2],
    [1.0, -4.2, 1.9, -2.3],
  ])
    N.floor(w, a, c, e, f, U, mat('parquet'), '#c8a47c');
  const kids = { y: U, in_: stripe, ic: '#b8c8c0', ...out },
    land = { y: U, in_: flor, ic: '#e8dcc0', ...out },
    bed = { y: U, in_: flor, ic: '#e4c4bc', ...out };
  N.wall(w, 5, 4.2, 1.9, 4.2, UH, { ...bed, ops: [pane(1.6, 1.2)] });
  N.wall(w, 1.9, 4.2, -0.9, 4.2, UH, { ...land, ops: [pane(1.3, 0.9, undefined, 0.9, 2.0)] });
  N.wall(w, -0.9, 4.2, -5, 4.2, UH, { ...kids, ops: [pane(1.5, 1.5)] });
  N.curtains(b, -2.4, U + 0.86, 4.03, 1.5, 1.26, '#4a7a7a', 0.26);
  N.curtains(b, 3.4, U + 0.86, 4.03, 1.2, 1.26, '#e8d8c8', 0.27);
  N.wall(w, -5, 4.2, -5, -4.2, UH, { ...kids, ops: [pane(4.2, 1.1, '#4a7a7a')] });
  N.wall(w, -5, -4.2, -0.9, -4.2, UH, { ...kids, ops: [pane(2, 1.2, '#4a7a7a')] });
  N.wall(w, -0.9, -4.2, 1.9, -4.2, UH, land);
  N.wall(w, 1.9, -4.2, 5, -4.2, UH, { ...bed, ops: [pane(1.5, 1.1, '#e8d8c8')] });
  N.wall(w, 5, -4.2, 5, 4.2, UH, bed);
  N.wall(w, -0.9, 4.2, -0.9, -4.2, UH, {
    crown: 'both',
    y: U,
    in_: flor,
    ic: '#e8dcc0',
    out: stripe,
    oc: '#b8c8c0',
    ops: [{ u: 4.0, w: 0.9, k: 'door' }],
  });
  N.wall(w, 1.9, -4.2, 1.9, 4.2, UH, {
    crown: 'both',
    y: U,
    in_: flor,
    ic: '#e8dcc0',
    out: flor,
    oc: '#e4c4bc',
    ops: [{ u: 0.9, w: 0.88, k: 'door' }],
  });
  N.ceil(w, -5, -4.2, 5, 4.2, U + UH, pl, '#efe6d2');
  // the rail round the stairwell. One post is a hockey stick; that was a repair for a week, in 1979
  b.use(wood({ rough: 0.42 }), '#8a5a34');
  b.bar(0.98, U + 0.92, 2.0, 0.98, U + 0.92, -2.3, 0.03, 8);
  b.bar(0.98, U + 0.92, 2.0, 1.9, U + 0.92, 2.0, 0.03, 8);
  b.use(pt(), TRIM);
  for (let i = 0; i <= 26; i++) if (i !== 20) b.cyl(0.98, U, 2.0 - i * 0.165, 0.015, 0.015, 0.92, 6);
  for (let i = 1; i < 6; i++) b.cyl(0.98 + i * 0.153, U, 2.0, 0.015, 0.015, 0.92, 6);
  {
    const z = 2.0 - 20 * 0.165;
    b.use(wood(), '#c8a070');
    b.box(0.98, U + 0.004, z, 0.022, 0.915, 0.034);
    b.col('#1c1a18');
    for (const y of [0.05, 0.075, 0.1, 0.8, 0.825]) b.box(0.98, U + y, z, 0.0245, 0.021, 0.0365);
    b.col('#c8402c');
    b.box(0.98, U + 0.42, z, 0.0245, 0.16, 0.0365);
  }
  w.phys.box(0.98, -0.15, 0.08, 4.3, U, U + 1, 0, { nocam: true });
  w.phys.box(1.45, 2.0, 0.9, 0.08, U, U + 1, 0, { nocam: true });
  // a board round the house between the floors: without it you look in under the bedroom
  const white = mat(null, { rough: 0.62, key: 'wpaint' });
  b.use(white, '#efe8d6');
  for (const s of [1, -1]) {
    b.box(0, H - 0.02, s * 4.24, 10.24, U - H + 0.06, 0.08);
    b.box(s * 5.04, H - 0.02, 0, 0.08, U - H + 0.06, 8.4);
  }
  // what it stands on
  b.use(mat('concrete'), '#9a988c');
  b.box(0, -0.75, -4.2, 10.24, 0.76, 0.2);
  b.box(0, -0.75, 4.2, 10.24, 0.76, 0.2);
  for (const s of [1, -1]) b.box(s * 5.02, -0.75, 0, 0.2, 0.76, 8.4);
  // the step at the back door
  b.box(-1.45, -0.6, -4.62, 1.3, 0.42, 0.7);
  b.box(-1.45, -0.6, -5.12, 1.3, 0.22, 0.36);
  w.phys.ramp(-1.45, -4.78, 1.3, 1.0, -0.02, GY, PI);
  // roof mass, so that the sun can't get in
  b.use(mat('shingle'), '#5a4a42');
  b.push()
    .t(0, U + UH + 0.12, 0)
    .ry(PI / 2);
  b.prism(
    [
      [-4.9, 0],
      [4.9, 0],
      [0, 3.1],
    ],
    -5.4,
    5.4,
  );
  b.pop();
  // the pipe of the sauna stove goes up the outside wall
  b.use(tin(), '#6a6c68');
  b.cyl(5.2, 1.2, -0.1, 0.07, 0.07, 5.7, 10);
  b.cyl(5.2, 6.88, -0.1, 0.13, 0.03, 0.1, 10);
  b.box(5.1, 1.5, -0.1, 0.2, 0.1, 0.1);
  // the meter Mr. Brandt reads
  small(b, () => {
    b.use(pt(), '#7a8480');
    b.box(0.35, 0.72, -4.34, 0.2, 0.34, 0.1, { r: 0.012 });
    b.cyl(0.35, 1.06, -4.33, 0.022, 0.022, 1.5, 7);
    b.push()
      .t(0.35, 0.95, -4.39)
      .rx(-PI / 2);
    b.use(ch(), '#a8aca4');
    b.cyl(0, 0, 0, 0.075, 0.075, 0.03, 16);
    b.use(pt(), '#e8e4d4');
    b.cyl(0, 0.03, 0, 0.064, 0.064, 0.012, 16);
    b.pop();
  });
}
export function porch(c: Ctx) {
  const { w, dayish, d, S } = c,
    b = w.b,
    white = mat(null, { rough: 0.62, key: 'wpaint' });
  b.use(mat('plank'), '#8f8676');
  b.box(0, -0.12, 5.35, 10, 0.1, 2.3);
  w.phys.box(0, 5.35, 10, 2.3, -1.5, -0.02);
  b.use(white, '#efe8d6');
  b.box(0, -0.4, 6.47, 10, 0.28, 0.05);
  const posts = [-4.9, -2.7, -0.55, 1.75, 3.4, 4.9];
  for (const x of posts) {
    b.box(x, -0.02, 6.36, 0.13, 2.5, 0.13);
    b.box(x, 2.34, 6.36, 0.22, 0.1, 0.22);
  }
  for (let i = 0; i < posts.length - 1; i++) {
    if (i === 2) continue;
    const a = posts[i],
      e = posts[i + 1];
    b.box((a + e) / 2, 0.76, 6.36, e - a, 0.06, 0.08);
    b.box((a + e) / 2, 0.1, 6.36, e - a, 0.05, 0.05);
    const k = Math.round((e - a) / 0.16);
    for (let j = 1; j < k; j++) b.box(a + ((e - a) * j) / k, 0.12, 6.36, 0.035, 0.66, 0.035);
    w.phys.box((a + e) / 2, 6.36, e - a, 0.12, -1, 0.9, 0, { nocam: true });
  }
  b.box(0, 2.48, 5.35, 10.2, 0.16, 2.4);
  /* lattice between the porch and the grass, or you look in under the floor */
  b.use(white, '#7a7a6c');
  b.box(0, -0.56, 6.42, 9.9, 0.24, 0.03);
  for (const s of [1, -1]) b.box(s * 4.94, -0.56, 5.35, 0.03, 0.46, 2.2);
  b.use(mat('board', { bump: 0.35 }), '#c8d4cc');
  b.box(0, 2.46, 5.3, 9.9, 0.02, 2.2);
  b.use(mat('shingle'), '#5a4a42');
  // its upper edge ends inside the wall, not in June's room
  b.push().t(0, 2.86, 5.5).rx(0.2);
  b.box(0, -0.05, 0, 10.7, 0.09, 2.6);
  b.pop();
  b.use(mat('plank'), '#8a8070');
  for (let i = 0; i < 3; i++) b.box(0.6, -0.17 - i * 0.15, 6.65 + i * 0.3, 1.9, 0.055, 0.33);
  w.phys.ramp(0.6, 6.98, 1.9, 1.05, -0.02, GY, 0);
  X.pumpkin(b, 1.55, -0.02, 6.05, 0.2);
  X.pumpkin(b, 1.22, -0.02, 6.16, 0.13);
  X.pumpkin(b, -0.35, -0.02, 6.12, 0.17);
  b.use(mat('kraft'), '#8a6a44');
  b.box(0.6, -0.02, 4.72, 0.86, 0.02, 0.5, { r: 0.005 });
  // the swing, and what lives on the porch
  b.push().t(-3.4, 0, 5.2);
  b.use(mat('plank'), '#c9bfa8');
  b.box(0, 0.42, 0, 1.4, 0.05, 0.46);
  b.box(0, 0.52, -0.22, 1.4, 0.46, 0.04);
  b.use(ch(), '#8a8a84');
  for (const s of [1, -1]) b.bar(s * 0.66, 0.45, 0, s * 0.66, 2.46, 0, 0.008, 4);
  b.solid(0, 0, 0, 1.5, 0.9, 0.5, { nocam: true });
  b.pop();
  N.broom(b, -0.78, -0.02, 4.42, 0, 0.1);
  S.pic(b, 'n114', -0.32, 1.72, 4.295, 0.32, 0.16);
  // ---- the porch light. It is always on
  const lx = 1.36,
    ly = 1.96,
    lz = 4.42;
  b.use(ch(), '#3a342c');
  b.box(lx, ly + 0.1, lz - 0.12, 0.1, 0.2, 0.04);
  b.tube(
    [
      [lx, ly + 0.24, lz - 0.1],
      [lx, ly + 0.3, lz - 0.04],
      [lx, ly + 0.24, lz],
    ],
    0.012,
    6,
  );
  b.use(tin(), '#2f4a48');
  b.lathe(
    lx,
    ly + 0.1,
    lz,
    [
      [0.13, -0.01],
      [0.115, 0.03],
      [0.045, 0.1],
      [0.02, 0.14],
    ],
    18,
  );
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 10), glow('#ffc070', 9));
  bulb.position.set(lx, ly + 0.04, lz);
  bulb.scale.y = 1.25;
  w.scene.add(bulb);
  const h = halo('#ffb260', 1.3, 0.6);
  h.position.copy(bulb.position);
  w.scene.add(h);
  const l = w.light(lx, ly - 0.1, lz + 0.25, '#ffb060', dayish ? 5 : 19, 11, { mesh: bulb, halo: h, tag: 'porch', moths: !dayish, pri: 2 });
  glowsOf(w).bulbs.set(l, bulb.position);
  w.obj.porch = l;
  w.obj.bulb = bulb.position.clone();
  w.obj.switchP = V(1.32, 1.25, 4.02);
  b.use(pt(), '#efe6d0');
  b.box(1.32, 1.2, 4.11, 0.075, 0.115, 0.012, { r: 0.003 });
  b.box(1.32, 1.245, 4.1, 0.014, 0.026, 0.02);
  /* nine moths come by themselves, as to every honest lamp. This one has been lit for two years without a break, and word gets round */
  const mo = new Moths(16, { size: 0.055, glow: 0.8, c: '#ffe2b0' });
  mo.centres([bulb.position], 16);
  w.scene.add(mo.mesh);
  w.obj.moths = mo;
  if (dayish && d.light !== 'dawn') mo.mesh.visible = false;
  if (!dayish) w.key = { p: V(lx, ly, lz + 0.12), t: V(0.7, -0.4, 6.6), c: C('#ffb468'), i: 17, ang: 1.25, r: 9 };
}
/**
 * The lamp that nobody put up. Where it stands on which day says `play/finds/lamp.ts`; seen from here that is only ever Saturday, across the road and a little to
 * the right, and Sunday morning, straight across, bent and dark. In the town this house stands at (-30, 26), and the road is 4.6 m nearer than here
 */
function extra({ w, d, dayish }: Ctx) {
  const v =
      d.date === 'sat' && !dayish ? 'late' : d.light === 'evening' ? 'dusk' : d.light === 'night' ? 'night' : d.light === 'dawn' ? 'dawn' : 'day',
    s = lampFor(v, d.date),
    x = s ? s.at[0] + 30 : 99,
    z = s ? s.at[1] - 26 + 4.6 : 99;
  if (!s || Math.abs(x) > 30 || z < 8) return;
  const yaw = s.at[2],
    by = (w.obj.streetLamps as LightDef[]).reduce((a, q) => (Math.hypot(q.p.x - x, q.p.z - z) < Math.hypot(a.p.x - x, a.p.z - z) ? q : a)),
    e: { light: LightDef; p: THREE.Vector3; top: THREE.Vector3; yaw: number; by: LightDef; follow: boolean } = {
      ...(d.light === 'dawn' ? bent(w, x, z, yaw) : straight(w, x, z, yaw, !dayish)),
      p: V(x, GY, z),
      yaw,
      by,
      follow: !dayish,
    };
  w.obj.extraLamp = e;
  w.mark('extralamp', x + Math.sin(yaw) * 1.6, z + Math.cos(yaw) * 1.6, yaw + PI, GY);
  /* it does what the honest one next to it does, a moment later */
  let t = 0;
  w.ups.push((dt) => {
    if (!e.follow || e.light.on === by.on) return void (t = 0);
    if ((t += dt) > 0.9) e.light.on = by.on;
  });
}
function straight(w: World, x: number, z: number, yaw: number, on: boolean) {
  const light = X.streetLamp(w, x, z, yaw, { on, tag: 'extra', y: GY, moths: false });
  return { light, top: light.p.clone() };
}
/** the same lamp on the last morning, as in `levels/town/lamps.ts`: bowed, dark, and one moth asleep on the glass */
function bent(w: World, x: number, z: number, yaw: number) {
  const b = w.b;
  b.push().t(x, GY, z).ry(yaw);
  b.use(mat('metal', { rough: 0.7 }), '#2b3532');
  b.cyl(0, 0, 0, 0.1, 0.075, 0.5, 8);
  b.cyl(0, 0.48, 0, 0.085, 0.085, 0.05, 8);
  const p = [
    [0.5, 0],
    [1.5, -0.03],
    [2.1, -0.02],
    [2.42, 0.1],
    [2.46, 0.3],
    [2.34, 0.51],
    [2.08, 0.69],
    [1.815, 0.915],
  ];
  b.tube(
    new THREE.CatmullRomCurve3(p.map(([h, f]) => new THREE.Vector3(0, h, f))).getPoints(22).map((q) => q.toArray()),
    0.047,
    8,
    false,
  );
  b.solid(0, 0, 0, 0.24, 2.4, 0.24, { nocam: true });
  b.push().t(0, 1.7, 1.03).rx(-0.75);
  const shade = [
    [0.235, -0.02],
    [0.225, 0],
    [0.15, 0.075],
    [0.075, 0.125],
    [0.05, 0.17],
    [0.001, 0.18],
  ];
  b.use(tin(), '#2c3b38').lathe(0, 0, 0, shade, 14);
  b.use(gloss(), '#a9aca4').sphere(0, -0.045, 0, 0.075, 0.09, 0.075, 12, 8);
  const top = b.world(0, -0.045, 0);
  small(b, () => {
    b.push().t(0.014, -0.1, 0.062).rx(-0.55).rz(0.4);
    b.use(tin(), '#6e6250').sphere(0, 0, 0.006, 0.0065, 0.017, 0.0065, 6, 5);
    for (const k of [1, -1]) b.col('#d6cbb0').quad([0, 0.013, 0.013], [k * 0.021, -0.014, 0.005], [k * 0.014, -0.026, 0.006], [0, -0.012, 0.014]);
    b.pop();
  });
  b.pop();
  b.pop();
  const light = w.light(top.x, top.y, top.z, '#ffb068', 60, 14, { tag: 'extra', noPool: true });
  light.on = false;
  return { light, top };
}
/** the ground, the street lamps and the air: always there. What stands in front of the house and behind it are parts of their own */
export function outside(c: Ctx) {
  const { w, d, dayish } = c;
  X.terrain(
    w,
    [-34, -20, 34, 30],
    2,
    () => mat('grass'),
    (x, z) => C('#fff').multiplyScalar(0.85 + 0.3 * noise2(x * 0.3, z * 0.3)),
  );
  /* at night both street lamps are out: then the porch is the only warm light on the shore, as Wren says. When they are lit they have moths (kit/glows.ts) */
  const lit = d.light === 'evening' || (d.light === 'night' && d.date !== 'mon');
  w.obj.streetLamps = [
    [-9, 14.6],
    [13, 14.6],
  ].map(([x, z]) => X.streetLamp(w, x, z, 0, { on: lit, y: GY }));
  if (d.light !== 'title') extra(c);
  // ---- dust in the rooms, leaves in the yard
  const du = motes(90, [7, 2.6, 7], {
    c: dayish ? '#fff0d0' : '#ffd8a0',
    size: 0.012,
    vel: [0.02, 0.01, 0.02],
    swirl: 0.25,
    add: true,
    kind: 'dot',
    op: d.light === 'home' || d.light === 'dawn' ? 0.5 : 0.2,
  }) as any;
  w.scene.add(du);
  w.ups.push(() => du.follow?.(E.cam));
  if (d.light === 'title' || d.light === 'dawn') {
    const lf = motes(50, [20, 7, 16], {
      c: '#d98a3a',
      size: 0.09,
      vel: [0.7, -0.5, 0.2],
      swirl: 0.8,
      kind: 'leaf',
      op: d.light === 'title' ? 0.5 : 1,
    }) as any;
    w.scene.add(lf);
    w.ups.push(() => lf.follow?.(E.cam));
  }
}
/** the path, the road, the trees along it, the lake and the hills */
export function front({ w, d }: Ctx) {
  const b = w.b,
    night = d.light === 'night' || d.light === 'title',
    eve = d.light === 'evening';
  const walk = (p: number[][], ww: number, y: number) => X.strip(w, p, ww, { m: mat('concrete'), y, crown: 0 });
  walk(
    [
      [0.6, 7.2],
      [0.6, 12.6],
    ],
    1.3,
    0.03,
  );
  walk(
    [
      [-34, 13.4],
      [34, 13.4],
    ],
    1.7,
    0.06,
  );
  const road = [
    [-34, 18.6],
    [34, 18.6],
  ];
  X.strip(w, road, 7, { m: mat('asphalt', { bump: 0.45 }), y: 0.03 });
  X.dashes(w, road, {});
  X.mailbox(b, 2.6, GY, 12.3, PI, 'Maki');
  const f = new Flora(w);
  f.maple(-4.6, 11.2, { h: 8, seed: 3, y: GY });
  /* from the door and from every window in front you see past it, across the road */
  f.maple(d.light === 'title' ? 7.5 : 11, 11.4, { h: 7, seed: 6, y: GY });
  f.maple(-14, 24.5, { h: 8, seed: 7, y: GY });
  f.birch(5, 25, { h: 9, seed: 9, y: GY });
  f.maple(18, 24.6, { h: 8, seed: 11, y: GY });
  for (const x of [-4.2, -2.6, 2.9, 4.4]) f.bush(x, 7.1, { r: 0.5, y: GY, seed: x * 3 + 20 });
  f.grass([-16, 7, 16, 12.6], 1100, (x) => Math.abs(x - 0.6) < 1, undefined, 0.3);
  f.litter([-14, 6.9, 14, 21], 700, () => false);
  f.done();
  const lk = lake(
    500,
    260,
    night
      ? { deep: '#0a1424', sky: '#1c2840', low: '#343c58', glit: '#b8c8f0', chop: 0.6 }
      : d.light === 'dawn'
        ? { deep: '#5a6478', sky: '#e8b0a0', low: '#ffd0a0', glit: '#ffe8c0', chop: 0.6 }
        : eve
          ? { deep: '#2a3450', sky: '#6a5070', low: '#a87068', glit: '#d8a090', chop: 0.6 }
          : { deep: '#4a6470', sky: '#b0c4cc', low: '#e0dcc8', glit: '#ffffff', chop: 0.8 },
  ) as any;
  lk.position.set(0, GY - 1.1, 160);
  w.scene.add(lk);
  w.obj.lake = lk;
  const hc = night ? '#141c30' : d.light === 'dawn' ? '#a88a94' : eve ? '#4a4260' : '#8a9aa0';
  X.hills(w, 260, 26, hc, -1.5, 1.5, -2, 5);
}
export function back({ w }: Ctx) {
  const f = new Flora(w);
  f.maple(-6, -9, { h: 8, seed: 21, y: GY });
  f.hedge(-11, -10, 11, -10, 1.6);
  f.litter([-10, -10, 10, -4.9], 250);
  f.done();
}
