import { World } from '../core/world';
import { mat, glow } from '../gfx/materials';
import { motes, halo } from '../gfx/fx';
import * as N from '../kit/int';
import { paint, fit, F, board, poster } from '../kit/signs';
import { Builder } from '../gfx/builder';
import { E } from '../core/engine';
import { PI, rng, V, noise2, TAU } from '../core/util';
/** Under the town hall. Everything the town would rather not have upstairs. */
export function archive(): World {
  const w = new World(0),
    b = w.b,
    H = 2.7,
    r = rng(51);
  w.name = 'archive';
  w.env = {
    interior: true,
    bg: '#07090a',
    fog: { c: '#0e1412', d: 0.022, max: 0.8 },
    hemi: { s: '#7a8c80', g: '#5a4a38', i: 0.95 },
    env: 0.35,
    rim: '#2c3a34',
    amb: 'archive',
    surface: 'concrete',
    post: { stock: 'works', exposure: 1.16, bloom: 0.5, sat: 0.96, shadow: '#6c7c78', high: '#948468', vig: 0.55 },
  };
  w.phys.height = () => -2;
  w.phys.bounds = [-7.4, -5.4, 7.4, 5.4];
  const br = mat('brick'),
    con = mat('concrete'),
    pl = mat('damp', { bump: 0.25 }),
    blk = mat(null, { rough: 0.5, key: 'iblack' }),
    wood = mat('wood', { rough: 0.6 });
  N.floor(w, -7.2, -5.2, 7.2, 5.2, 0, con, '#a8a090');
  N.ceil(w, -7.2, -5.2, 7.2, 5.2, H, pl, '#8a8676');
  N.wall(w, -7.2, -5.2, 7.2, -5.2, H, { in_: br, ic: '#f0dcc4', base: null });
  N.wall(w, 7.2, -5.2, 7.2, 5.2, H, { in_: br, ic: '#f0dcc4', base: null });
  N.wall(w, 7.2, 5.2, -7.2, 5.2, H, { in_: br, ic: '#f0dcc4', base: null, ops: [{ u: 1.7, w: 1.1, k: 'door', y1: 2.2 }] });
  N.wall(w, -7.2, 5.2, -7.2, -5.2, H, { in_: br, ic: '#f0dcc4', base: null });
  w.obj.door = new N.Door(w, 5.5, 0, 5.2, 0, { w: 1.06, h: 2.16, metal: true, col: '#5a6a5e', window: true });
  for (const x of [-3.4, 0.6, 4.4]) {
    b.use(con, '#9a9484');
    b.box(x, 0, -1.6, 0.4, H, 0.4, { solid: true });
    b.box(x, H - 0.34, 0, 0.34, 0.34, 10.2);
  }
  N.pipe(
    w,
    [
      [-7.1, 2.3, 4.7],
      [6.9, 2.3, 4.7],
    ],
    0.07,
    '#6a5a48',
  );
  N.pipe(
    w,
    [
      [-6.8, 2.42, -5],
      [-6.8, 2.42, 4.9],
    ],
    0.05,
    '#5a6a60',
  );
  N.pipe(
    w,
    [
      [-6.5, 2.5, -5],
      [-6.5, 2.5, 4.9],
    ],
    0.035,
    '#7a4a34',
  );
  // shelving: thirty-five years in boxes
  let k = 0;
  for (const z of [-4.75, -3.2])
    for (let i = 0; i < 6; i++) {
      if (z === -3.2 && i === 3) continue;
      const x = -6.0 + i * 1.72;
      N.shelf(w, [x, 0, z, z === -3.2 ? 0 : 0], 1.6, 2.15, { n: 5, kind: i % 3 === 2 ? 'mixed' : 'boxes', metal: true, seed: 60 + k++, D: 0.46 });
      b.use(mat(null, { rough: 0.6 }), '#efe6d0');
      if (i % 2 === 0) {
        b.box(x, 2.2, z + 0.24, 0.4, 0.13, 0.01);
      }
    }
  N.files(w, [6.78, 0, -4.4, -PI / 2], 5, 1.34, '#6f7a6c');
  N.files(w, [6.78, 0, -1.6, -PI / 2], 3, 1.34, '#7a6f5c');
  // the reader
  N.table(w, [0.9, 0, 1.5, 0], 1.9, 0.95, 0.76, '#7a5a3a');
  {
    b.push().t(0.9, 0.76, 1.45);
    b.use(mat(null, { rough: 0.55, key: 'hammer' }), '#8a9484');
    b.box(0, 0, -0.1, 0.62, 0.16, 0.6, { r: 0.02 });
    b.box(0, 0.16, -0.3, 0.6, 0.6, 0.22, { r: 0.03 });
    b.box(0, 0.7, -0.08, 0.6, 0.08, 0.62, { r: 0.025 });
    for (const s of [1, -1]) b.box(s * 0.285, 0.16, -0.05, 0.035, 0.56, 0.5);
    b.use(blk, '#1a1c1a');
    b.box(0, 0.165, 0.02, 0.5, 0.006, 0.34);
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.37, 0.1, 0.02)
        .rz((s * -PI) / 2);
      b.use(mat(null, { rough: 0.3, metal: 0.8 }), '#b8b4a8');
      b.cyl(0, 0, 0, 0.06, 0.06, 0.03, 18);
      b.pop();
    }
    const t = paint('microf', 320, 400, (g, a, h) => {
      g.fillStyle = '#d8e8d8';
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#1c2a22';
      fit(g, 'Marrow Current', a / 2, 34, a * 0.86, 38, F.cap);
      g.fillRect(16, 60, a - 32, 3);
      for (let c = 0; c < 3; c++) for (let i = 0; i < 24; i++) g.fillRect(18 + c * 98, 176 + i * 9, 84 * (0.7 + 0.3 * r()), 3.4);
      g.fillRect(18, 76, 184, 88);
      for (let i = 0; i < 9; i++) g.fillRect(214, 78 + i * 10, 88, 4);
    });
    const q = new Builder();
    q.M.copy(b.M);
    q.use(glow('#eaffea', 1.25, { map: t }));
    q.pic(0, 0.43, -0.186, 0.5, 0.52);
    const g = q.build(w.scene);
    b.pop();
    const l = w.light(0.9, 1.25, 1.95, '#c8f0d0', 1.7, 4.5, { mesh: g.children as any, tag: 'reader' });
    w.obj.readerL = l;
    w.obj.reader = V(0.9, 1.2, 1.6);
  }
  N.chair(w, [0.9, 0, 2.35, PI], '#7a5a3a', '#6a2f24');
  N.lamp(w, [1.62, 0.76, 1.6, -2.4], 'desk', { i: 8, r: 5, shade: '#2f5a4a' });
  N.books(b, 0.16, 0.76, 1.7, 4, 9);
  b.use(mat(null, { rough: 0.3, key: 'china' }), '#e8dcc0');
  b.cyl(1.4, 0.76, 1.86, 0.036, 0.042, 0.09, 14);
  for (let i = 0; i < 9; i++) {
    b.use(mat('kraft'), r.pick(['#ffffff', '#c8b89a']));
    b.box(0.24 + (i % 3) * 0.075, 0.76 + Math.floor(i / 3) * 0.04, 1.25, 0.07, 0.04, 0.07);
  }
  // the town they drowned, under glass
  {
    b.push().t(-3.6, 0, 2.6);
    b.use(wood, '#7a5030');
    b.box(0, 0, 0, 2.5, 0.8, 1.5, { r: 0.01, solid: { nocam: true } });
    b.use(mat('grass', { bump: 0.2 }), '#a8b48a');
    b.box(0, 0.8, 0, 2.4, 0.02, 1.4);
    b.use(mat(null, { rough: 0.9 }), '#b8a88a');
    b.box(0, 0.822, 0, 2.3, 0.004, 0.11);
    b.box(-0.35, 0.822, 0, 0.07, 0.004, 1.3);
    const q = rng(36);
    for (let i = 0; i < 22; i++) {
      const s = i % 2 ? 1 : -1,
        x = -1.05 + Math.floor(i / 2) * 0.2 + q.r(-0.02, 0.02),
        z = s * q.r(0.17, 0.52);
      if (Math.abs(x + 0.35) < 0.08) continue;
      const W = q.r(0.07, 0.11),
        D = q.r(0.07, 0.11),
        h = q.r(0.05, 0.08);
      b.use(mat(null, { rough: 0.8 }), q.pick(['#d8d0b8', '#b8b49e', '#c8a890', '#a8b4b0']));
      b.box(x, 0.82, z, W, h, D);
      b.use(mat(null, { rough: 0.9 }), q.pick(['#5a4038', '#4a4a44', '#6a3a2c']));
      b.push().t(x, 0.82 + h, z);
      b.prism(
        [
          [-W / 2 - 0.006, 0],
          [W / 2 + 0.006, 0],
          [0, 0.045],
        ],
        -D / 2 - 0.006,
        D / 2 + 0.006,
      );
      b.pop();
    }
    b.use(mat(null, { rough: 0.8 }), '#efe8d8');
    b.box(1.08, 0.82, 0, 0.17, 0.1, 0.12);
    b.box(0.97, 0.82, 0, 0.06, 0.22, 0.06);
    b.push().t(0.97, 1.04, 0);
    b.cyl(0, 0, 0, 0.045, 0.001, 0.12, 4);
    b.pop();
    for (let i = 0; i < 60; i++) {
      b.use(mat(null, { rough: 1 }), q.pick(['#c8702c', '#d99a3a', '#5a6a40', '#a84a24']));
      const x = q.r(-1.15, 1.15),
        z = (q() < 0.5 ? 1 : -1) * q.r(0.16, 0.66);
      b.sphere(x, 0.86, z, 0.02, 0.026, 0.02, 7, 5);
    }
    b.use(mat(null, { rough: 0.03, transparent: true, opacity: 0.13, env: 2.6, key: 'vitrine' }), '#c8dcd8');
    for (const s of [1, -1]) {
      b.push().t(0, 1.1, s * 0.74);
      b.pic(0, 0, 0, 2.48, 0.6);
      b.pop();
    }
    b.push()
      .t(0, 1.4, 0)
      .rx(-PI / 2);
    b.pic(0, 0, 0, 2.48, 1.48);
    b.pop();
    b.use(mat(null, { rough: 0.3, metal: 0.8 }), '#a88a4a');
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.bar(sx * 1.24, 0.8, sz * 0.74, sx * 1.24, 1.4, sz * 0.74, 0.008, 6);
    board(b, 0, 0.55, 0.756, 1.3, 0.2, 'Old Marrow, 1951', { bg: '#c8a85a', fg: '#2a2010', frame: null, font: F.cap });
    b.pop();
    w.obj.model = V(-3.6, 1.1, 2.6);
    w.light(-3.6, 2.3, 2.6, '#ffd8a0', 13, 5);
    N.lamp(w, [-3.6, H, 2.6, 0], 'ceil', { on: true, i: 0.1, r: 1, drop: 0.25, shade: '#2f4a42' });
  }
  // map, noticeboard, phone, a locked cage
  {
    b.push()
      .t(-7.1, 1.55, 1.6)
      .ry(PI / 2);
    const t = paint('valley', 700, 460, (g, a, h) => {
      g.fillStyle = '#dcc89a';
      g.fillRect(0, 0, a, h);
      g.strokeStyle = 'rgba(110,70,30,.5)';
      g.lineWidth = 1.6;
      for (let k2 = 0; k2 < 15; k2++) {
        g.beginPath();
        for (let i = 0; i <= 60; i++) {
          const q = (i / 60) * TAU,
            R = 60 + k2 * 25 + 24 * noise2(Math.cos(q) * 1.6 + k2 * 0.1, Math.sin(q) * 1.6);
          const x = a / 2 + Math.cos(q) * R * 1.4,
            y = h / 2 + Math.sin(q) * R * 0.75;
          i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      }
      g.fillStyle = 'rgba(50,110,130,.5)';
      g.beginPath();
      g.ellipse(a / 2, h / 2, 225, 118, 0.1, 0, 7);
      g.fill();
      g.strokeStyle = '#a8301c';
      g.lineWidth = 4;
      g.setLineDash([12, 8]);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = '#2a1c10';
      fit(g, 'Marrow Valley', a / 2, 40, 320, 40, F.cap);
      fit(g, 'land to be flooded', a / 2, h * 0.42, 240, 26, F.ov, 700);
      g.fillStyle = '#2a1c10';
      for (let i = 0; i < 14; i++) g.fillRect(a * 0.34 + i * 18, h * 0.52 + (i % 2) * 16, 9, 9);
      fit(g, 'U.S. Navy, 1950', a * 0.82, h * 0.92, 190, 22, F.ov, 600);
    });
    b.use(wood, '#5a3a22');
    b.box(0, -0.63, -0.015, 1.84, 1.26, 0.02);
    poster(b, 0, 0, 0, 1.76, 1.16, t, 0.7);
    b.pop();
    w.obj.map = V(-6.9, 1.5, 1.6);
  }
  N.wallphone(w, [-7.1, 1.42, -0.9, PI / 2], '#1c1a18');
  w.obj.phone = V(-7.0, 1.4, -0.9);
  {
    const cz = -2.1;
    void cz;
    b.use(mat('metal'), '#5a645c');
    const cx0 = 3.4,
      cz0 = -4.9,
      cz1 = -2.35;
    for (let i = 0; i <= 12; i++) {
      const z = cz0 + ((cz1 - cz0) * i) / 12;
      b.bar(cx0, 0, z, cx0, 2.4, z, 0.01, 5);
    }
    for (let i = 0; i <= 12; i++) {
      const x = cx0 + (2.2 * i) / 12;
      if (x > 4.3 && x < 5.2) continue;
      b.bar(x, 0, cz1, x, 2.4, cz1, 0.01, 5);
    }
    for (const y of [0.02, 1.2, 2.4]) {
      b.bar(cx0, y, cz0, cx0, y, cz1, 0.016, 5);
      if (y !== 1.2) b.bar(cx0, y, cz1, cx0 + 2.2, y, cz1, 0.016, 5);
    }
    b.solid(cx0, 0, (cz0 + cz1) / 2, 0.08, 2.4, cz1 - cz0, { nocam: true });
    b.solid(3.85, 0, cz1, 0.9, 2.4, 0.08, { nocam: true });
    b.solid(5.45, 0, cz1, 0.5, 2.4, 0.08, { nocam: true });
    board(b, 3.8, 1.75, cz1 + 0.03, 0.62, 0.26, 'Evacuation', { sub: '1951', bg: '#efe6d0', fg: '#2a2217', font: F.ov, wt: 800, frame: null });
    N.shelf(w, [4.6, 0, -4.8, 0], 2.1, 2.0, { n: 5, kind: 'boxes', metal: true, seed: 90, D: 0.42 });
    w.obj.cage = V(4.75, 1.0, -4.4);
    w.obj.gate = V(4.75, 1.2, cz1);
  }
  N.crate(b, -1.6, 0, 3.9, 0.3);
  N.crate(b, -1.2, 0, 4.4, -0.1, 0.5, 0.4);
  N.crate(b, -1.5, 0.35, 4.1, 0.6, 0.38, 0.3);
  N.crate(b, 2.9, 0, 4.5, 0.2, 0.5, 0.36);
  {
    b.use(mat('fabric'), '#6a5a4a');
    b.box(-5.6, 0, 4.55, 0.5, 0.9, 0.4, { r: 0.06, solid: { nocam: true } });
  }
  N.stool(w, [-2.2, 0, -1.0, 0], 0.5);
  N.crate(b, -2.2, 0.5, -1.0, 0.4, 0.38, 0.28);
  // stairs behind the door, just a landing
  N.floor(w, 4.6, 5.2, 6.4, 7, 0, con, '#a8a090');
  w.phys.bounds[3] = 6.8;
  for (let i = 0; i < 9; i++) {
    b.use(con, '#8a8474');
    b.box(5.5, 0, 6.2 + i * 0.28, 1.5, 0.18 * (i + 1), 0.28);
  }
  w.light(5.5, 2.3, 6.4, '#ffcf90', 9, 5);
  N.tube(w, 3.6, H - 0.06, 1.2, 0, { fl: 'tube', i: 15, r: 7.5 });
  N.tube(w, -1.6, H - 0.06, -2.4, 0, { fl: 'dying', i: 13, r: 7, tag: 'bad' });
  N.tube(w, -5.4, H - 0.06, -3.9, 0, { i: 11, r: 7 });
  N.tube(w, 4.9, H - 0.06, -3.7, 0, { i: 11, r: 6, tag: 'cage' });
  {
    const h = halo('#ffd8a0', 0.8, 0.2);
    h.position.set(-3.6, 2.2, 2.6);
    w.scene.add(h);
  }
  {
    const d = motes(120, [7, 2.6, 6], {
      c: '#e8f0d8',
      size: 0.011,
      vel: [0.015, -0.008, 0.02],
      swirl: 0.25,
      add: true,
      kind: 'dot',
      op: 0.4,
    } as any) as any;
    w.scene.add(d);
    w.ups.push(() => d.follow?.(E.cam));
  }
  w.mark('start', 5.5, 4.4, PI, 0)
    .mark('stairs', 5.5, 6.0, PI, 0)
    .mark('reader', 0.9, 2.3, PI, 0)
    .mark('readside', 2.3, 2.0, -PI * 0.6, 0)
    .mark('model', -3.6, 4.0, PI, 0)
    .mark('map', -6.2, 1.6, -PI / 2, 0)
    .mark('phone', -6.4, -0.9, -PI / 2, 0)
    .mark('aisle', -1.0, -4.0, -PI / 2, 0)
    .mark('cage', 4.75, -3.8, PI, 0)
    .mark('gate', 4.75, -1.7, PI, 0)
    .mark('mid', 2.6, 0.2, PI, 0)
    .mark('box', -6.0, -2.6, PI, 0);
  w.build();
  return w;
}
