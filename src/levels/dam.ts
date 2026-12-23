import * as THREE from 'three';
import { World, Env } from '../core/world';
import { mat, glow } from '../gfx/materials';
import { lake } from '../gfx/sky';
import { motes, mist, halo, shafts } from '../gfx/fx';
import * as X from '../kit/ext';
import * as N from '../kit/int';
import { paint, fit, F, board, poster } from '../kit/signs';
import { parkedCar } from '../kit/cars';
import { Builder } from '../gfx/builder';
import { Flora } from '../kit/flora';
import { E } from '../core/engine';
import { PI, rng, V, TAU, lerp } from '../core/util';
export type DamV = 'inside' | 'shaft' | 'gate';
const inEnv = (o: any = {}): Env => ({
  interior: true,
  bg: '#060908',
  fog: { c: '#0e1714', d: 0.016, max: 0.85 },
  hemi: { s: '#98a49c', g: '#5e5444', i: 1.15 },
  face: 0.8,
  env: 0.5,
  rim: '#2c463e',
  amb: 'dam',
  surface: 'concrete',
  cold: 0.4,
  post: { stock: 'works', exposure: 1.24, bloom: 0.55, sat: 1.0, shadow: '#74807c', high: '#948868', vig: 0.52 },
  ...o,
});
const haz = (w: number) =>
  paint('haz' + w, 256, 32, (g, a, h) => {
    g.fillStyle = '#d9a82a';
    g.fillRect(0, 0, a, h);
    g.fillStyle = '#1c1a16';
    for (let i = -1; i < 9; i++) {
      g.beginPath();
      g.moveTo(i * 32, h);
      g.lineTo(i * 32 + 16, h);
      g.lineTo(i * 32 + 40, 0);
      g.lineTo(i * 32 + 24, 0);
      g.fill();
    }
  });
export function dam(v: DamV): World {
  return v === 'inside' ? inside() : v === 'shaft' ? shaft() : gate();
}
const bulkhead = (w: World, x: number, y: number, z: number, yaw: number, o: any = {}) => {
  const b = w.b;
  b.push().t(x, y, z).ry(yaw);
  b.use(mat('metal'), '#6a746c');
  b.box(0, -0.09, 0.03, 0.3, 0.18, 0.06, { r: 0.01 });
  const q = new Builder();
  q.M.copy(b.M);
  q.use(glow(o.c || '#ffc47a', 4));
  q.sphere(0, 0, 0.08, 0.12, 0.065, 0.05, 12, 8);
  const g = q.build(w.scene);
  b.use(mat('metal'), '#3a423c');
  for (const s of [-0.07, 0, 0.07])
    b.tube(
      [
        [s, -0.08, 0.06],
        [s, -0.05, 0.15],
        [s, 0.05, 0.15],
        [s, 0.08, 0.06],
      ],
      0.006,
      5,
      false,
    );
  const l = w.light(0, 0, 0.3, o.c || '#ffc47a', o.i ?? 9, o.r ?? 6.5, { mesh: g.children as any, tag: o.tag, fl: o.fl });
  b.pop();
  return l;
};
/** corridors, breaker room, the control gallery over the turbine hall, Vale's office */
function inside(): World {
  const w = new World(0),
    b = w.b,
    H = 3.0;
  w.name = 'dam';
  w.env = inEnv();
  w.phys.height = () => -8;
  w.phys.bounds = [-20.6, -8, 21, 6.2];
  const con = mat('concrete'),
    form = mat('formwork'),
    blk = mat(null, { rough: 0.5, key: 'iblack' }),
    metal = mat('metal', { rough: 0.75 }),
    gc = '#c8d4c0',
    dk = '#5a7a6a';
  w.surf = (x, z) => (z > 1.4 && Math.abs(x) < 8.5 ? 'metal' : 'concrete');
  N.floor(w, -20.4, -7.4, 20.4, 1.4, 0, con, '#a8ada0');
  N.floor(w, -8.4, 1.4, 8.4, 6, 0, mat('lino'), '#8a9a88');
  N.ceil(w, -20.4, -7.4, 20.4, 1.4, H, form, '#8a9086');
  N.ceil(w, -8.4, 1.4, 8.4, 6, H, form, '#8a9086');
  const W = (ax: number, az: number, bx: number, bz: number, ops: N.Op[] = [], c = gc) => {
    N.wall(w, ax, az, bx, bz, H, {
      in_: mat('plaster', { bump: 0.35 }),
      ic: c,
      out: mat('plaster', { bump: 0.35 }),
      oc: c,
      base: '#4a5e52',
      trim: '#5a6e62',
      ops,
    });
  };
  W(-20.4, -1.4, 20.4, -1.4, [
    { u: 7.4, w: 1.1, k: 'door' },
    { u: 16.4, w: 1.1, k: 'door' },
    { u: 23.4, w: 1.1, k: 'door' },
    { u: 33.4, w: 1.1, k: 'door' },
  ]);
  W(20.4, 1.4, 8.4, 1.4);
  W(-8.4, 1.4, -20.4, 1.4);
  W(8.4, 1.4, -8.4, 1.4, [
    { u: 2.4, w: 1.9, k: 'arch', y1: 2.3 },
    { u: 8.4, w: 3, k: 'win', y0: 1.0, y1: 2.2 },
    { u: 14.4, w: 1.9, k: 'arch', y1: 2.3 },
  ]);
  W(-20.4, 1.4, -20.4, -1.4, [{ u: 1.4, w: 1.1, k: 'door' }]);
  W(20.4, -1.4, 20.4, 1.4);
  for (const x of [-18, -10.4, -9, -2, 0.6, 9.2, 11, 17.4]) W(x, -1.4, x, -7.4);
  W(-20.4, -7.4, 20.4, -7.4);
  W(-8.4, 6, -8.4, 1.4);
  W(8.4, 1.4, 8.4, 6);
  {
    b.use(mat(null, { rough: 0.6, key: 'ipaint' }), dk);
    for (const z of [-1.31, 1.31])
      for (let x = -20; x < 20; x += 2) {
        const op = z < 0 ? [-13, -4, 3, 13] : [-6, 6];
        if (op.some((q) => Math.abs(x + 1 - q) < (z < 0 ? 1.7 : 2.1)) || (z > 0 && Math.abs(x + 1) < 2.4)) continue;
        b.box(x + 1, 0.12, z, 2.0, 0.98, 0.012);
      }
    b.use(mat(null, { rough: 0.6, key: 'ipaint' }), '#d9a82a');
    b.box(0, 0.003, 0.9, 40.6, 0.004, 0.09);
  }
  w.obj.entry = new N.Door(w, -20.4, 0, 0, PI / 2, { w: 1.06, metal: true, col: '#5a6e62', window: true });
  w.obj.d1 = new N.Door(w, -13, 0, -1.4, 0, { w: 1.06, metal: true, col: '#6a7a6e', window: true, dir: 1 }).snap(1.5);
  w.obj.d2 = new N.Door(w, -4, 0, -1.4, 0, { w: 1.06, metal: true, col: '#6a7a6e', window: true, dir: 1 }).snap(1.5);
  w.obj.d3 = new N.Door(w, 3, 0, -1.4, 0, { w: 1.06, col: '#8a6844', glass: true, dir: 1 });
  w.obj.d4 = new N.Door(w, 13, 0, -1.4, 0, { w: 1.06, metal: true, col: '#6a7a6e', dir: 1 }).snap(1.5);
  for (const [x, t] of [
    [-11.9, 'Lockers'],
    [-2.9, 'Breakers'],
    [4.1, 'Dr. C. Vale'],
    [14.1, 'Stores'],
  ] as any)
    board(b, x + 0.05, 1.7, -1.29, 0.66, 0.2, t, { bg: '#e8e0c8', fg: '#2a322c', font: F.ov, wt: 700, frame: null });
  // pipes overhead
  N.pipe(
    w,
    [
      [-20, 2.72, -0.95],
      [20, 2.72, -0.95],
    ],
    0.09,
    '#5a7a6a',
  );
  N.pipe(
    w,
    [
      [-20, 2.8, -0.65],
      [20, 2.8, -0.65],
    ],
    0.05,
    '#a8603a',
  );
  N.pipe(
    w,
    [
      [-20, 2.78, 1.05],
      [20, 2.78, 1.05],
    ],
    0.07,
    '#6a6a5a',
  );
  N.pipe(
    w,
    [
      [19.8, 2.72, -0.95],
      [19.8, 0.1, -0.95],
    ],
    0.09,
    '#5a7a6a',
  );
  // lockers
  for (let i = 0; i < 9; i++) {
    b.use(metal, i % 4 === 2 ? '#7a8a7a' : '#6a7c70');
    const x = -17.5 + i * 0.5;
    b.box(x, 0, -7.0, 0.47, 1.9, 0.5, { r: 0.008 });
    b.use(blk, '#23302a');
    for (let k = 0; k < 4; k++) b.box(x, 1.5 + k * 0.06, -6.745, 0.26, 0.014, 0.006);
    b.box(x + 0.16, 0.95, -6.74, 0.02, 0.09, 0.016);
  }
  b.solid(-15.5, 0, -7, 4.6, 1.9, 0.5);
  w.hide(-12.0, -6.5, 0, false);
  w.hide(-17.2, -5.9, PI / 2, true);
  b.use(mat('plank'), '#a88a62');
  b.box(-15.2, 0.42, -4.6, 3, 0.06, 0.4, { solid: { nocam: true } });
  for (const s of [-1.2, 1.2]) b.box(-15.2 + s, 0, -4.6, 0.06, 0.42, 0.3);
  {
    b.use(mat('fabric'), '#c8702c');
    b.box(-13.8, 0.48, -4.6, 0.42, 0.12, 0.3, { r: 0.05 });
    b.use(mat(null, { rough: 0.35 }), '#e8c23a');
    b.sphere(-16.2, 0.55, -4.6, 0.14, 0.1, 0.17, 14, 9);
  }
  w.obj.marcus = V(-14.5, 1.3, -6.7);
  // breakers
  for (let i = 0; i < 6; i++) {
    const x = -8.4 + i * 1.1;
    b.use(metal, '#7a8c80');
    b.box(x, 0, -7.05, 1.06, 2.2, 0.5, { r: 0.012 });
    b.use(metal, '#8c9e90');
    b.box(x, 0.12, -6.79, 0.96, 1.98, 0.02, { r: 0.006 });
    for (let k = 0; k < 3; k++) {
      b.use(blk, '#23282a');
      b.box(x - 0.24 + k * 0.24, 1.2, -6.77, 0.12, 0.3, 0.03, { r: 0.006 });
      b.use(mat(null, { rough: 0.5 }), '#c8402c');
      b.box(x - 0.24 + k * 0.24, 1.36, -6.73, 0.03, 0.12, 0.06, { r: 0.006 });
      b.use(glow(k === i % 3 ? '#ff4a2a' : '#5aff8a', 2.6));
      b.box(x - 0.24 + k * 0.24, 1.62, -6.775, 0.03, 0.03, 0.01);
    }
  }
  b.solid(-5.65, 0, -7.05, 6.7, 2.2, 0.5);
  b.push()
    .t(-2.12, 1.35, -4.4)
    .ry(-PI / 2);
  b.use(metal, '#6a746a');
  b.box(0, -0.5, 0, 1.3, 1.0, 0.14, { r: 0.012 });
  b.use(mat(null, { map: haz(1), rough: 0.6, key: 'haz' }));
  b.pic(0, 0.44, 0.073, 1.26, 0.1);
  b.pop();
  w.obj.panel = V(-2.3, 1.35, -4.4);
  w.hide(-8.3, -2.2, 0, true);
  N.crate(b, -8.4, 0, -2.1, 0.1, 0.6, 0.5);
  N.crate(b, -8.4, 0.5, -2.1, 0.5, 0.45, 0.36);
  // Vale's office
  N.rug(w, [5, 0, -4.4, 0], 3.4, 2.4, '#5a2f28', '#b8904a', '#2c3f38');
  N.table(w, [6.6, 0, -4.4, -PI / 2], 1.9, 0.95, 0.77, '#6a4428');
  N.swivel(w, [7.7, 0, -4.4, -PI / 2], '#4a2f24');
  N.chair(w, [5.3, 0, -4.4, PI / 2 + 0.2], '#6a4428', '#5a2f28');
  N.lamp(w, [6.7, 0.77, -3.7, -2], 'desk', { i: 11, r: 5.5, shade: '#2f5a4a', tag: 'office' });
  N.shelf(w, [4.4, 0, -7.1, 0], 3.2, 2.3, { n: 6, seed: 77 });
  N.files(w, [8.7, 0, -6.5, -PI / 2], 3, 1.34, '#6a7466');
  N.books(b, 6.4, 0.77, -5.0, 5, 3);
  N.deskphone(w, [6.85, 0.77, -4.9, -1.2]);
  {
    b.push()
      .t(6.5, 0.775, -4.35)
      .ry(-PI / 2 + 0.1);
    b.use(mat('kraft'), '#6a3a2c');
    b.box(0, 0, 0, 0.62, 0.03, 0.42, { r: 0.004 });
    b.use(mat(null, { rough: 0.9 }), '#efe4c8');
    for (const s of [1, -1]) b.box(s * 0.148, 0.03, 0, 0.285, 0.018, 0.39);
    b.use(blk, '#3a342c');
    for (const s of [1, -1]) for (let i = 0; i < 15; i++) b.box(s * 0.148 - 0.02, 0.0485, -0.17 + i * 0.024, 0.2, 0.0006, 0.004);
    b.pop();
    w.obj.ledger = V(6.4, 0.95, -4.35);
  }
  {
    b.push()
      .t(0.7, 1.6, -4.2)
      .ry(PI / 2);
    const t = paint('bellplan', 512, 640, (g, a, h) => {
      g.fillStyle = '#1f4468';
      g.fillRect(0, 0, a, h);
      g.strokeStyle = 'rgba(200,225,240,.18)';
      g.lineWidth = 1;
      for (let i = 0; i < 26; i++) {
        g.beginPath();
        g.moveTo(i * 20, 0);
        g.lineTo(i * 20, h);
        g.stroke();
        g.beginPath();
        g.moveTo(0, i * 26);
        g.lineTo(a, i * 26);
        g.stroke();
      }
      g.strokeStyle = '#dcecf4';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(170, 130);
      g.bezierCurveTo(160, 300, 120, 380, 90, 430);
      g.lineTo(a - 90, 430);
      g.bezierCurveTo(a - 120, 380, a - 160, 300, a - 170, 130);
      g.closePath();
      g.stroke();
      g.strokeRect(150, 90, a - 300, 38);
      g.setLineDash([8, 7]);
      for (const R of [150, 200, 250]) {
        g.beginPath();
        g.arc(a / 2, 430, R, 0.35, PI - 0.35);
        g.stroke();
      }
      g.setLineDash([]);
      g.fillStyle = '#dcecf4';
      fit(g, 'Deep Bell', a / 2, 50, 300, 44, F.cap);
      fit(g, '41 tons. 11.3 cycles. Sept. 1951', a / 2, h - 34, a * 0.86, 24, F.ov, 600);
    });
    b.use(mat('wood'), '#4a3020');
    b.box(0, -0.75, 0, 1.16, 1.5, 0.03);
    poster(b, 0, 0, 0.018, 1.08, 1.4, t, 0.6);
    b.pop();
    w.obj.plan = V(0.9, 1.6, -4.2);
  }
  N.picture(w, [6.2, 1.75, -7.3, 0], 0.8, 0.55, 'crew51', (g, a, h) => {
    g.fillStyle = '#a89e84';
    g.fillRect(0, 0, a, h);
    g.fillStyle = '#4a4436';
    for (let i = 0; i < 8; i++) {
      g.beginPath();
      g.arc(a * (0.1 + i * 0.115), h * (0.4 + 0.05 * (i % 2)), 9, 0, 7);
      g.fill();
      g.fillRect(a * (0.06 + i * 0.115), h * 0.5, a * 0.08, h * 0.5);
    }
  });
  w.hide(8.6, -2.4, -PI / 2, true);
  N.crate(b, 8.7, 0, -2.0, 0.1, 0.55, 0.5);
  b.push().t(4.4, 2.3, -7.18);
  b.pop();
  // stores
  for (let i = 0; i < 3; i++) N.shelf(w, [12.2 + i * 1.9, 0, -7.1, 0], 1.7, 2.1, { n: 4, kind: 'boxes', metal: true, seed: 110 + i, D: 0.46 });
  N.crate(b, 16.6, 0, -4, 0.2, 0.7, 0.6);
  N.crate(b, 16.5, 0.6, -4.1, 0.5, 0.5, 0.4);
  w.hide(16.4, -5.4, -PI / 2, true);
  {
    b.use(metal, '#a8602c');
    for (const [x, z] of [
      [11.6, -2.3],
      [11.7, -3.0],
    ]) {
      b.cyl(x, 0, z, 0.3, 0.3, 0.9, 18, { solid: { nocam: true } } as any);
    }
  }
  // corridor clutter to hide behind
  for (const [x, z, a] of [
    [-9.8, 0.75, 0],
    [10, -0.85, 0],
    [16.2, 0.8, 0],
  ] as any) {
    b.use(mat('plank'), '#a88a62');
    b.box(x, 0, z, 1.1, 0.95, 0.75, { solid: { nocam: true } });
    b.use(blk, '#3a2c1c');
    b.box(x, 0.45, z, 1.12, 0.05, 0.77);
    void a;
  }
  w.hide(-11.0, 0.8, 0, true);
  w.hide(11.2, -0.85, PI, true);
  w.hide(15.0, 0.85, 0, true);
  // control gallery
  {
    b.push().t(0, 0, 5.2);
    for (let i = 0; i < 7; i++) {
      b.push()
        .t(-6 + i * 2, 0, 0)
        .ry(PI);
      b.use(metal, '#7c8e82');
      b.box(0, 0, 0, 1.96, 0.85, 0.7, { r: 0.012 });
      b.push().t(0, 0.87, 0).rx(0.32);
      b.use(metal, '#a8b4a4');
      b.box(0, 0, 0, 1.92, 0.04, 0.7);
      const r = rng(i * 9 + 4);
      for (let k = 0; k < 15; k++) {
        const X0 = -0.85 + (k % 5) * 0.42,
          Z = -0.2 + Math.floor(k / 5) * 0.2,
          q = r();
        if (q < 0.35) {
          b.use(glow('#ffc060', 1.1));
          b.push()
            .t(X0, 0.042, Z)
            .rx(-PI / 2);
          b.pic(0, 0, 0, 0.2, 0.12);
          b.pop();
        } else if (q < 0.7) {
          b.use(glow(r.pick(['#ff4a2a', '#5aff8a', '#ffb03a']), r() < 0.6 ? 2.6 : 0.2));
          b.cyl(X0, 0.04, Z, 0.022, 0.018, 0.02, 10);
        } else {
          b.use(blk, '#1f2422');
          b.cyl(X0, 0.04, Z, 0.034, 0.028, 0.03, 12);
        }
      }
      b.pop();
      b.solid(0, 0, 0, 1.96, 1.05, 0.75, { nocam: true });
      b.pop();
    }
    b.pop();
    w.hide(-7.7, 4.1, PI, true);
    w.hide(0, 4.3, PI, true);
    w.hide(7.7, 4.1, PI, true);
    for (const x of [-4, 3]) N.swivel(w, [x, 0, 4.1, 0.2], '#3a423c');
  }
  {
    b.use(mat(null, { rough: 0.6, key: 'ipaint' }), '#5a6e62');
    b.box(0, 0, 5.98, 16.8, 0.95, 0.1);
    b.box(0, 2.55, 5.98, 16.8, 0.45, 0.1);
    for (let i = 0; i <= 8; i++) b.box(-8.4 + i * 2.1, 0.9, 5.98, 0.09, 1.7, 0.1);
    b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.08, env: 1.8, key: 'ctlglass' }), '#b8d0c8');
    b.pic(0, 1.75, 5.98, 16.8, 1.6);
    w.phys.box(0, 5.98, 16.8, 0.12, -1, 3);
  }
  // turbine hall, seen through the glass
  {
    b.push().t(0, 3, 0);
    b.use(con, '#8a9488');
    b.quad([-17, -7, 27], [17, -7, 27], [17, -7, 6], [-17, -7, 6]);
    b.use(form, '#a8b0a4');
    b.box(0, -7, 27.2, 34, 14, 0.4);
    for (const s of [1, -1]) b.box(s * 17.2, -7, 16.5, 0.4, 14, 21.5);
    b.box(0, 6.6, 16.5, 34, 0.4, 21.5);
    b.box(0, -7, 6.0, 34, 3.95, 0.2);
    for (let i = 0; i < 4; i++) {
      const x = -12 + i * 8;
      b.use(metal, '#4f8070');
      b.cyl(x, -7, 15.5, 2.9, 2.8, 3.1, 40);
      b.use(metal, '#d9a82a');
      b.cyl(x, -3.9, 15.5, 2.95, 2.95, 0.14, 40);
      b.use(metal, '#6a8a7c');
      b.cyl(x, -3.76, 15.5, 2.2, 1.9, 0.9, 40);
      b.cyl(x, -2.86, 15.5, 0.8, 0.7, 0.9, 24);
      b.use(mat(null, { rough: 0.3, metal: 0.9 }), '#b8bcb0');
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.9, 12), mat(null, { rough: 0.3, metal: 0.9 }));
      sh.position.set(x, 1.4, 15.5);
      w.scene.add(sh);
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * TAU;
        b.use(metal, '#3f6a5c');
        b.box(x + Math.sin(a) * 2.9, -6.6, 15.5 + Math.cos(a) * 2.9, 0.24, 2.5, 0.24);
      }
      const g = halo('#ffc070', 1.6, 0.6);
      g.position.set(x, 7.4, 15.5);
      w.scene.add(g);
      const l = w.light(x, 3.0, 15.5, '#ffd090', 150, 18, { tag: 'hall', pri: i === 1 || i === 2 ? 2.2 : 1.5 });
      void l;
    }
    w.key = { p: V(0, 9, 9.5), t: V(0, -4, 17), c: '#ffd8a0', i: 520, ang: 1.05, r: 34 } as any;
    b.use(metal, '#c8982a');
    b.box(0, 3.9, 13.2, 33.6, 0.5, 0.35);
    b.box(0, 3.9, 17.8, 33.6, 0.5, 0.35);
    b.box(-5, 4.4, 15.5, 1.4, 0.7, 5.4);
    b.pop();
  }
  // elevator at the east end
  {
    b.push()
      .t(20.3, 0, 0)
      .ry(-PI / 2);
    b.use(metal, '#8c9a90');
    b.box(0, 0, 0, 2.0, 2.4, 0.08);
    b.use(metal, '#a8b4a8');
    for (const s of [1, -1]) b.box(s * 0.48, 0.03, 0.05, 0.94, 2.25, 0.03, { r: 0.006 });
    b.use(mat(null, { map: haz(1), rough: 0.6, key: 'haz' }));
    b.pic(0, 2.52, 0.06, 2.0, 0.16);
    b.use(blk, '#23282a');
    b.box(1.25, 1.1, 0.04, 0.12, 0.24, 0.03);
    b.use(glow('#ffb03a', 2.6));
    b.sphere(1.25, 1.26, 0.06, 0.025, 0.025, 0.015, 10, 7);
    b.pop();
    w.obj.lift = V(20.0, 1.2, 0);
    board(b, 0, 0, 0, 0.001, 0.001, ' ', { frame: null });
    b.push()
      .t(20.22, 2.75, 0)
      .ry(-PI / 2);
    board(b, 0, 0, 0.03, 1.5, 0.26, 'Shaft. Authorized only', { bg: '#a83a2c', fg: '#f4ead4', font: F.ov, wt: 800, frame: null });
    b.pop();
  }
  for (const x of [-17, -8, 1, 10, 18]) N.tube(w, x, H - 0.12, 0.2, 0, { i: 13, r: 7, tag: 'cor', c: '#d8eedc', fl: x === 10 ? 'dying' : undefined });
  bulkhead(w, -20.2, 2.4, 0.95, PI / 2, { tag: 'cor' });
  bulkhead(w, 20.2, 2.75, 0.95, -PI / 2, { c: '#ff6a4a', i: 6, tag: 'cor' });
  N.tube(w, -14, H - 0.12, -4.6, 0, { i: 12, r: 7, tag: 'rooms' });
  N.tube(w, -5.4, H - 0.12, -4.4, 0, { i: 12, r: 7, tag: 'rooms' });
  N.tube(w, 14, H - 0.12, -4.4, 0, { i: 10, r: 6.5, tag: 'rooms', fl: 'tube' });
  for (const x of [-5, 0, 5]) {
    const l = w.light(x, 2.4, 3.6, '#a8e8c8', 6, 6, { tag: 'gal' });
    void l;
  }
  w.mark('entry', -19.4, 0, PI / 2, 0)
    .mark('locker', -13.2, -3.4, PI, 0)
    .mark('lockerdoor', -13, -0.3, PI, 0)
    .mark('breaker', -4, -3.2, PI, 0)
    .mark('panel', -3.0, -4.4, PI / 2, 0)
    .mark('office', 3.4, -2.6, PI, 0)
    .mark('officedoor', 3, -0.3, PI, 0)
    .mark('ledger', 5.8, -3.6, PI / 2, 0)
    .mark('gallery', 0, 3.2, 0, 0)
    .mark('galL', -6, 3, 0, 0)
    .mark('galR', 6, 3, 0, 0)
    .mark('stores', 13.4, -3.2, PI, 0)
    .mark('lift', 19.2, 0, PI / 2, 0)
    .mark('pA', -16, 0, PI / 2, 0)
    .mark('pB', -1, 0, PI / 2, 0)
    .mark('pC', 17.5, 0, -PI / 2, 0)
    .mark('pD', 8.5, 0, -PI / 2, 0)
    .mark('gA', -6.6, 3.3, PI / 2, 0)
    .mark('gB', 6.6, 3.3, -PI / 2, 0);
  w.build();
  return w;
}
/** where the forty-one-ton bell hangs over black water */
function shaft(): World {
  const w = new World(0),
    b = w.b,
    R = 10,
    R0 = 4.7,
    H = 15;
  w.name = 'shaft';
  w.env = inEnv({
    fog: { c: '#0c1a1c', d: 0.016, k: 0.08, y: 0, max: 0.9 },
    hemi: { s: '#8ca4aa', g: '#4c5a54', i: 1.55 },
    face: 0.72,
    env: 0.7,
    rim: '#3f7a78',
    amb: 'dam',
    surface: 'metal',
    cold: 0.6,
    post: { stock: 'works', exposure: 1.3, bloom: 0.65, sat: 0.98, shadow: '#6c7f82', high: '#988866', vig: 0.55 },
  });
  const con = mat('concrete'),
    form = mat('formwork'),
    metal = mat('metal', { rough: 0.75 }),
    blk = mat(null, { rough: 0.5, key: 'iblack' });
  w.phys.height = (x, z) => {
    const q = Math.hypot(x, z);
    return (q > R0 && q < R + 0.3) || (Math.abs(x) < 1.3 && z < -9 && z > -24) ? 0 : -9;
  };
  w.phys.bounds = [-10, -22.4, 10, 10];
  w.surf = () => 'metal';
  b.use(form, '#a8b4ac');
  {
    /* the round wall, with a doorway cut where the tunnel comes in */ const DA = Math.asin(1.3 / R),
      ring = (a0: number, a1: number, y0: number, y1: number, n: number, m: number) => {
        for (const f of [false, true]) {
          const Q = f ? R + 0.02 : R;
          b.surf(
            n,
            m,
            (u, q) => {
              const a = lerp(a0, a1, u),
                y = lerp(y0, y1, q);
              return [Math.sin(a) * Q, y, Math.cos(a) * Q];
            },
            { flip: f, us: (16 * (a1 - a0)) / TAU, vs: (5 * (y1 - y0)) / (H + 5) },
          );
        }
      };
    ring(PI + DA, PI + TAU - DA, -5, H, 62, 6);
    ring(PI - DA, PI + DA, 2.7, H, 3, 5);
    ring(PI - DA, PI + DA, -5, 0, 3, 2);
  }
  for (let i = 0; i < 28; i++) {
    const a = ((i + 0.5) / 28) * TAU;
    if (Math.abs(Math.atan2(Math.sin(a - PI), Math.cos(a - PI))) < 0.14) continue;
    w.phys.box(Math.sin(a) * (R + 0.1), Math.cos(a) * (R + 0.1), 2.35, 0.5, -1, 6, a);
  }
  b.use(mat('metal', { rough: 0.8 }), '#6a7a72');
  b.surf(
    64,
    3,
    (u, q) => {
      const a = u * TAU,
        r = lerp(R0, R, q);
      return [Math.sin(a) * r, 0, Math.cos(a) * r];
    },
    { us: 14, vs: 2, flip: true },
  );
  b.surf(
    64,
    1,
    (u, q) => {
      const a = u * TAU;
      return [Math.sin(a) * R0, -q * 0.35, Math.cos(a) * R0];
    },
    { us: 14, vs: 0.3, flip: true },
  );
  {
    const p: number[][] = [];
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * TAU;
      p.push([Math.sin(a) * (R0 + 0.12), Math.cos(a) * (R0 + 0.12)]);
    }
    N.railing(w, p, 0, '#c9a03a');
  }
  // the bell
  {
    const g = new THREE.Group();
    g.position.y = 6.3;
    const bb = new Builder();
    bb.use(mat(null, { rough: 0.42, metal: 0.8, env: 1.4 }), '#7a6a48');
    bb.lathe(
      0,
      -5.1,
      0,
      [
        [2.5, 0],
        [2.42, 0.1],
        [2.2, 0.35],
        [1.85, 0.95],
        [1.62, 1.9],
        [1.5, 2.9],
        [1.3, 3.5],
        [0.85, 3.9],
        [0.3, 4.05],
        [0.001, 4.08],
      ],
      64,
    );
    bb.use(mat(null, { rough: 0.5, metal: 0.8 }), '#5a4e36');
    for (const [y, r] of [
      [0.32, 2.24],
      [1.0, 1.86],
      [2.9, 1.52],
    ]) {
      const c: number[][] = [];
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * TAU;
        c.push([Math.sin(a) * r, -5.1 + y, Math.cos(a) * r]);
      }
      bb.tube(c, 0.045, 7, false);
    }
    bb.use(metal, '#3c4a44');
    bb.cyl(0, -1.05, 0, 0.5, 0.5, 1.4, 20);
    bb.box(0, 0.1, 0, 3.2, 0.5, 0.6);
    bb.build(g);
    g.traverse((m: any) => {
      if (m.isMesh) {
        m.castShadow = m.receiveShadow = true;
      }
    });
    w.scene.add(g);
    w.obj.bell = g;
    w.obj.bellK = 0;
    w.ups.push((dt, t) => {
      w.obj.bellK = Math.max(0, w.obj.bellK - dt * 0.35);
      g.rotation.z = 0.012 * w.obj.bellK * Math.sin(t * 38);
      g.position.x = 0.02 * w.obj.bellK * Math.sin(t * 61);
    });
  }
  b.use(metal, '#4a5a52');
  for (const s of [1, -1]) {
    b.box(0, 6.3, s * 0.9, R * 2 + 0.2, 0.7, 0.4);
    b.box(s * 0.9, 7.0, 0, 0.4, 0.6, R * 2 + 0.2);
  }
  // striker ram, coming in from the +x wall
  {
    const g = new THREE.Group();
    g.position.set(6.2, 2.1, 0);
    const q = new Builder();
    q.use(metal, '#c8982a');
    q.push().rz(PI / 2);
    q.cyl(0, 0, 0, 0.55, 0.55, 2.6, 20);
    q.use(mat(null, { rough: 0.25, metal: 0.95 }), '#c8ccc4');
    q.cyl(0, 2.6, 0, 0.26, 0.26, 1.2, 16);
    q.use(blk, '#2a2c2a');
    q.cyl(0, 3.5, 0, 0.42, 0.36, 0.45, 18);
    q.pop();
    q.build(g);
    w.scene.add(g);
    w.obj.ram = g;
    b.use(metal, '#5a6a60');
    b.box(7.4, 0, 0, 3, 1.5, 1.5, { solid: true, r: 0.03 });
    b.use(mat(null, { map: haz(1), rough: 0.6, key: 'haz' }));
    b.push().t(7.4, 1.2, 0.76);
    b.pic(0, 0, 0, 2.9, 0.24);
    b.pop();
    b.push().t(7.4, 1.2, -0.76).ry(PI);
    b.pic(0, 0, 0, 2.9, 0.24);
    b.pop();
  }
  // water, with something else's light in it
  {
    const lk = lake(20, 20, { deep: '#04100f', sky: '#0e2a28', low: '#17403a', glit: '#6ad0b8', chop: 0.35 }) as any;
    lk.position.set(0, -2.6, 0);
    w.scene.add(lk);
    w.obj.water = lk;
    const l = w.light(0, -1.6, 0, '#5ad0b8', 60, 14, { tag: 'deep', fl: 'pulse', pri: 1.6 });
    void l;
    w.key = { p: V(-3.5, 14.2, -5.5), t: V(0.4, 1.5, 0.4), c: '#cfe8e4', i: 620, ang: 0.62, r: 26 } as any;
    w.scene.add(shafts(6, [-3.6, -3.6, 3.6, 3.6], -2.6, 9, '#7ae0cc', 0.045, 4));
  }
  // Vale's console on the -x side
  {
    b.push()
      .t(-8.0, 0, 0)
      .ry(PI / 2);
    for (const s of [-1, 0, 1]) {
      b.push().t(s * 1.5, 0, 0.0);
      b.use(metal, '#7c8e82');
      b.box(0, 0, 0, 1.46, 0.9, 0.66, { r: 0.012 });
      b.push().t(0, 0.92, 0.02).rx(0.32);
      b.use(metal, '#a8b4a4');
      b.box(0, 0, 0, 1.42, 0.04, 0.62);
      const r = rng(40 + s);
      for (let k = 0; k < 12; k++) {
        b.use(glow(r.pick(['#ffb03a', '#5aff8a', '#ff5a3a']), r() < 0.7 ? 2.4 : 0.2));
        b.cyl(-0.6 + (k % 6) * 0.24, 0.04, -0.14 + Math.floor(k / 6) * 0.26, 0.026, 0.02, 0.02, 10);
      }
      b.pop();
      b.pop();
    }
    b.solid(0, 0, 0, 4.5, 1.1, 0.7, { nocam: true });
    b.use(metal, '#c8402c');
    b.cyl(0.0, 1.0, 0.12, 0.09, 0.08, 0.05, 18);
    b.pop();
    w.obj.console = V(-7.7, 1.15, 0);
    for (let i = 0; i < 4; i++) {
      const a = -PI / 2 + (i - 1.5) * 0.17;
      N.rack(w, [Math.sin(a) * 9.4, 0, Math.cos(a) * 9.4, a + PI], 2.2, { seed: 60 + i });
    }
    const l = w.light(-7.6, 1.7, 0, '#ffc070', 11, 6, { tag: 'console' });
    void l;
  }
  // ladders of light up the walls, a spiral of pipes
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.39;
    b.use(metal, '#5a6e62');
    const p: number[][] = [];
    for (let k = 0; k <= 3; k++) p.push([Math.sin(a) * 9.8, -4 + k * 6, Math.cos(a) * 9.8]);
    b.tube(p, 0.1, 9, false);
    bulkhead(w, Math.sin(a + 0.39) * 9.85, 2.9, Math.cos(a + 0.39) * 9.85, a + 0.39 + PI, { i: 34, r: 13, tag: 'ring' });
  }
  // way in: tunnel on -z
  N.ceil(w, -1.3, -23, 1.3, -9.7, 2.7, form, '#8a9086');
  N.wall(w, -1.3, -9.8, -1.3, -23, 2.7, { in_: mat('plaster', { bump: 0.35 }), ic: '#b8c8b8', base: '#4a5e52' });
  N.wall(w, 1.3, -23, 1.3, -9.8, 2.7, { in_: mat('plaster', { bump: 0.35 }), ic: '#b8c8b8', base: '#4a5e52' });
  b.use(con, '#8a9488');
  b.quad([-1.3, 0.004, -9.6], [1.3, 0.004, -9.6], [1.3, 0.004, -23], [-1.3, 0.004, -23]);
  b.use(form, '#a8b4ac');
  b.box(0, 2.7, -9.95, 2.6, 0.0, 0.0);
  N.wall(w, 1.3, -22.6, -1.3, -22.6, 2.7, { in_: mat('plaster', { bump: 0.35 }), ic: '#b8c8b8', ops: [{ u: 1.3, w: 1.1, k: 'door' }] });
  w.obj.door = new N.Door(w, 0, 0, -22.6, 0, { w: 1.06, metal: true, col: '#a83a2c', window: true });
  bulkhead(w, -1.2, 2.2, -14, PI / 2, { tag: 'tun', i: 9 });
  bulkhead(w, 1.2, 2.2, -19, -PI / 2, { tag: 'tun', i: 9 });
  b.use(blk, '#0a0e0c');
  b.push().t(0, 0, -9.92);
  b.pop();
  {
    const d = motes(150, [9, 6, 9], {
      c: '#a8e8d8',
      size: 0.014,
      vel: [0.01, 0.05, 0.01],
      swirl: 0.3,
      add: true,
      kind: 'dot',
      op: 0.45,
    } as any) as any;
    w.scene.add(d);
    w.ups.push(() => d.follow?.(E.cam));
    w.scene.add(mist(10, [-4, -4, 4, 4], -1.6, 6, '#5ab0a0', 0.13, 2));
  }
  w.obj.hum = V(0, 2.4, 0);
  w.mark('door', 0, -21.6, 0, 0)
    .mark('tunnel', 0, -14, 0, 0)
    .mark('in', 0, -8.2, 0, 0)
    .mark('console', -6.9, 0, -PI / 2, 0)
    .mark('vale', -6.85, 0.9, PI / 2, 0)
    .mark('wren', -5.6, -4.4, 0.7, 0)
    .mark('north', 0.5, -6.4, 0, 0)
    .mark('east', 5.6, 4.2, -PI * 0.75, 0)
    .mark('south', 0, 6.6, PI, 0)
    .mark('west', -6.2, 2.8, PI / 2, 0)
    .mark('edge', -2.2, -5.2, 0.4, 0);
  w.build();
  return w;
}
/** the road along the top. Water on one side, a long drop on the other, a locked gate at the end */
function gate(): World {
  const w = new World(0),
    b = w.b,
    r = rng(9);
  w.name = 'gate';
  w.env = {
    sky: {
      top: '#0a1226',
      mid: '#182840',
      low: '#2c3e54',
      stars: 0.75,
      cloud: 0.45,
      cloudCol: '#121c2c',
      cloudLit: '#30425c',
      moon: [0.2, 0.42, 0.88],
      moonI: 1,
    },
    fog: { c: '#1a283a', sun: '#30465c', d: 0.011, k: 0.05, y: 0, max: 0.94 },
    sun: { c: '#9cbcf0', i: 1.9, dir: [0.2, 0.6, 0.75] },
    hemi: { s: '#5a7098', g: '#2c3230', i: 1.3 },
    env: 0.7,
    wind: 1.4,
    wet: 0.4,
    rim: '#34507a',
    amb: 'shorenight',
    cold: 1,
    post: { stock: 'night', exposure: 1.25, bloom: 0.65, sat: 1, shadow: '#6a7c94', high: '#928468', vig: 0.55 },
  };
  const con = mat('concrete'),
    form = mat('formwork'),
    metal = mat('metal', { rough: 0.75 });
  w.phys.height = (x, z) => (x > 33 ? 0.02 * (x - 33) : z > 4.6 ? -7 : z < -4.6 ? -30 : 0);
  w.phys.bounds = [-29.4, -4.1, 62, 4.1];
  w.surf = () => 'road';
  b.use(con, '#b8bcb0');
  b.box(2, -26, 0, 64, 25.98, 9.6);
  w.phys.box(2, 0, 64, 9.6, -5, 0);
  X.strip(
    w,
    [
      [-30, 0],
      [36, 0],
    ],
    6.8,
    { m: mat('asphalt', { bump: 0.45 }), y: 0.02, crown: 0.02 },
  );
  X.strip(
    w,
    [
      [33, 0],
      [50, 0.4],
      [84, 5],
    ],
    7,
    { m: mat('asphalt', { bump: 0.45 }), y: 0.05 },
  );
  X.dashes(
    w,
    [
      [-28, 0],
      [34, 0],
    ],
    {},
  );
  for (const s of [1, -1]) {
    b.use(con, '#b0b4a8');
    b.box(2, 0, s * 4.5, 64, 1.05, 0.42);
    b.box(2, 1.05, s * 4.5, 64, 0.1, 0.56);
    w.phys.box(2, s * 4.5, 64, 0.5, -1, 1.15, 0, { nocam: true });
    for (let i = 0; i < 9; i++) b.box(-28 + i * 7.6, 0, s * 4.62, 0.8, 1.3, 0.6);
  }
  // station house at the west end
  b.push()
    .t(-32.4, 0, 0)
    .ry(PI / 2);
  b.use(form, '#a8aca0');
  b.box(0, 0, 0, 9.4, 6.4, 6);
  b.solid(0, 0, 0, 9.6, 7, 6);
  b.use(con, '#8a8e84');
  b.box(0, 6.4, 0, 10, 0.5, 6.6);
  X.door_(b, 0, 0, 3.02, '#5a6e62', { w: 1.2, h: 2.2, trim: '#7a8a7e' });
  for (const s of [-3, 3]) X.window_(b, w, s, 1.4, 3.02, 1.4, 1.1, { lit: '#a8793a', trim: '#7a8a7e' });
  board(b, 0, 3.6, 3.05, 5.4, 0.9, 'Marrow Dam', { sub: 'U.S. Naval Acoustic Station', bg: '#23405a', fg: '#f0e8d4' });
  b.pop();
  bulkhead(w, -29.36, 2.75, 0, PI / 2, { i: 22, r: 10 });
  // gate and fence at the east end
  const fence = (g: THREE.Object3D | null, x0: number, z0: number, x1: number, z1: number) => {
    const q = g ? new Builder() : b,
      L = Math.hypot(x1 - x0, z1 - z0),
      n = Math.round(L / 2.4);
    const t = paint('chain', 64, 64, (c, a) => {
      c.clearRect(0, 0, a, a);
      c.strokeStyle = '#c8ccc4';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(a, a);
      c.moveTo(a, 0);
      c.lineTo(0, a);
      c.stroke();
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    q.use(mat(null, { map: t, alphaTest: 0.4, rough: 0.5, metal: 0.4, side: THREE.DoubleSide, key: 'chain' }), '#a8b0a8');
    q.quad([x0, 0.05, z0], [x1, 0.05, z1], [x1, 2.6, z1], [x0, 2.6, z0], [0, 0, L * 5, 0, L * 5, 13, 0, 13]);
    q.use(metal, '#8a948c');
    for (let i = 0; i <= n; i++) q.bar(lerp(x0, x1, i / n), 0, lerp(z0, z1, i / n), lerp(x0, x1, i / n), 2.75, lerp(z0, z1, i / n), 0.035, 7);
    for (const y of [0.1, 1.35, 2.6]) q.bar(x0, y, z0, x1, y, z1, 0.022, 6);
    if (g) {
      (q as Builder).build(g as any);
    }
  };
  const GX = 32;
  w.obj.gates = [] as THREE.Group[];
  for (const s of [1, -1]) {
    const g = new THREE.Group();
    g.position.set(GX, 0, s * 3.9);
    fence(g, 0, 0, 0, -s * 3.85);
    w.scene.add(g);
    w.obj.gates.push(g);
  }
  w.obj.gateCol = w.phys.box(GX, 0, 0.3, 8, -1, 3, 0, { nocam: true });
  fence(null, GX, 4.1, GX, 9);
  fence(null, GX, -4.1, GX, -9);
  b.use(mat(null, { map: haz(1), rough: 0.6, key: 'haz' }));
  w.mark('gate', GX - 1.6, 0, PI / 2, 0);
  {
    b.push()
      .t(GX - 1.8, 0, 3.5)
      .ry(-PI / 2);
    b.use(form, '#a8aca0');
    b.box(0, 0, 0, 1.6, 2.5, 1.5, { solid: true });
    b.use(con, '#8a8e84');
    b.box(0, 2.5, 0, 1.9, 0.14, 1.8);
    X.window_(b, w, 0, 1.1, 0.77, 0.9, 0.9, { lit: '#a8793a', trim: '#7a8a7e' });
    b.pop();
  }
  for (const s of [1, -1]) {
    const x = GX - 0.4;
    b.use(metal, '#5a645c');
    b.bar(x, 0, s * 4.3, x, 5.2, s * 4.3, 0.06, 8);
    b.box(x - 0.15, 5.1, s * 4.3, 0.5, 0.3, 0.4);
    const h = halo('#e8f0ff', 2, 0.8);
    h.position.set(x - 0.45, 5.2, s * 4.3);
    w.scene.add(h);
    const l = w.light(x - 1.6, 4.6, s * 3.4, '#dce8ff', 50, 15, { tag: 'flood', pri: 1.3 });
    void l;
  }
  for (const [x, z] of [
    [-18, 3.6],
    [-6, -3.6],
    [6, 3.6],
    [18, -3.6],
  ])
    X.streetLamp(w, x, z, z > 0 ? PI : 0, { on: true, tag: 'crest', y: 0 });
  b.use(mat('plank'), '#a88a62');
  for (const [x, z] of [
    [-12, -2.6],
    [0.5, 2.5],
    [11, -2.4],
    [22.6, 2.2],
  ]) {
    b.box(x, 0, z, 1.3, 1.0, 1.0, { solid: { nocam: true } });
    N.crate(b, x + 0.9, 0, z + 0.3, 0.4, 0.6, 0.5);
    w.hide(x - 1.1, z, PI / 2, true);
  }
  parkedCar(b, 'pickup', '#5a6a72', -20, 0.03, -2.7, PI / 2);
  parkedCar(b, 'sedan', '#5a6a72', 13.6, 0.03, 2.7, -PI / 2);
  const lk = lake(700, 500, { deep: '#050c14', sky: '#14243a', low: '#26384c', glit: '#b8d0f8', chop: 0.9 }) as any;
  lk.position.set(0, -3.2, 256);
  w.scene.add(lk);
  X.hills(w, 330, 34, '#101a2c', -1.5, 1.5, -6, 3);
  X.hills(w, 180, 44, '#0c1420', 1.7, 4.6, -40, 9);
  const f = new Flora(w);
  w.phys.height = (
    (h0) => (x: number, z: number) =>
      h0(x, z)
  )(w.phys.height);
  for (let i = 0; i < 40; i++) {
    const x = r.r(36, 86),
      z = r.s() * r.r(6.5, 34);
    f.pine(x, z, { h: r.r(9, 17), seed: i, y: 0 } as any);
  }
  f.grass([34, -14, 70, 14], 500, (_x, z) => Math.abs(z) < 4.4, undefined, 0.6);
  f.done();
  X.terrain(
    w,
    [32.6, -46, 110, 46],
    4,
    () => mat('grass'),
    () => new THREE.Color('#b8c0a8'),
    -0.06,
  );
  w.scene.add(mist(14, [-30, 6, 60, 40], -1.5, 18, '#5a7890', 0.1, 6));
  w.mark('door', -28.2, 0, PI / 2, 0)
    .mark('start', -26.5, 0, PI / 2, 0)
    .mark('mid', 2, 0, PI / 2, 0)
    .mark('climb', -23, 3.2, PI / 2, 0)
    .mark('truckfar', 60, 0.6, -PI / 2, 0.1)
    .mark('truckin', 26, 0, -PI / 2, 0)
    .mark('truckstop', 24, 0.2, -PI / 2, 0);
  w.build();
  return w;
}
