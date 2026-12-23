// Quarter Moon, the arcade
import * as THREE from 'three';
import type { World } from '../../core/world';
import { Builder } from '../../gfx/builder';
import { mat, glow } from '../../gfx/materials';
import { board, paint, fit, F } from '../../kit/signs';
import { PI, rng } from '../../core/util';
import { FRONT, type Lot, type When } from './shell';
export const arcade = (w: World, l: Lot, v: When) => build(w, l.x, FRONT[l.side], v !== 'day' && v !== 'dusk' && v !== 'final');
/** the arcade, open at the front, with cabinets that can be switched on one by one */
function build(w: World, x: number, z: number, lit: boolean) {
  const b = w.b,
    y = 0.14,
    W = 11.6,
    D = 13,
    H = 3.5;
  b.push().t(x, y, z);
  w.obj.arc = { cabs: [] as any[] };
  b.use(mat('brick'), '#b8a0b0');
  for (const s of [1, -1]) {
    b.box(s * (W / 2 - 0.15), -0.3, -D / 2, 0.3, H + 3.4, D);
    b.solid(s * (W / 2 - 0.15), -1, -D / 2, 0.3, 8, D);
  }
  b.box(0, -0.3, -D + 0.15, W, H + 3.4, 0.3);
  b.solid(0, -1, -D + 0.15, W, 8, 0.3);
  b.box(0, H - 0.6, -0.3, W, 3.7, 0.6);
  for (const [a, c] of [
    [-W / 2, -1.2],
    [1.2, W / 2],
  ]) {
    b.box((a + c) / 2, -0.3, -0.3, c - a, 1.0, 0.6);
    b.solid((a + c) / 2, -0.3, -0.3, c - a, 3.4, 0.6, { nocam: true });
    b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.07, env: 1.4, key: 'arcglass' }), '#bcd0d0');
    b.pic((a + c) / 2, 1.8, 0, c - a, 2.2);
    b.use(mat('brick'), '#b8a0b0');
  }
  b.use(mat('carpet'), '#3a2f5a');
  b.box(0, -0.2, -D / 2, W - 0.5, 0.215, D - 0.4);
  b.solid(0, -1, -D / 2, W, 1.015, D);
  b.use(mat('ceiling'), '#4a4a5a');
  b.box(0, H, -D / 2, W, 0.15, D);
  b.solid(0, H, -D / 2, W, 0.3, D);
  b.use(mat('panel'), '#6a5a7a');
  for (const s of [1, -1]) b.box(s * (W / 2 - 0.32), 0, -D / 2, 0.05, 1.2, D - 0.6);
  board(b, 0, 4.0, 0.06, W * 0.9, 1.2, 'Quarter Moon', { bg: '#1c1838', fg: '#ffd05a', sub: 'arcade. snacks. no running', lit: lit ? 1.5 : 0.5 });
  const mm = glow('#ffd05a', lit ? 4 : 0.6);
  b.use(mm);
  const cr: number[][] = [];
  for (let i = 0; i <= 14; i++) {
    const a = 0.9 + (i / 14) * 4.5;
    cr.push([-W * 0.36 + Math.cos(a) * 0.8, 5.8 + Math.sin(a) * 0.8, 0.1]);
  }
  b.tube(cr, (t) => 0.02 + 0.11 * Math.sin(t * PI), 7);
  const names = ['Moth Run', 'Sub Hunt', 'Dig Deep', 'Night Mail', 'Loon Lake', 'Saw Mill', 'Rust Belt', 'Star Pike'];
  const cc = ['#58e0c8', '#5a9aff', '#ff9a4a', '#ffd84a', '#8a7aff', '#ff6a5a', '#7aff8a', '#ff7ac8'];
  for (let i = 0; i < 8; i++) {
    const s = i < 4 ? -1 : 1,
      k = i % 4,
      cx = s * (W / 2 - 0.85),
      cz = -2.4 - k * 2.5;
    b.push()
      .t(cx, 0.02, cz)
      .ry(s < 0 ? 0 : PI);
    b.use(mat(null, { rough: 0.45, key: 'cab' }), ['#23202c', '#2c2438', '#1c2a34', '#34201c'][k]);
    b.prism(
      [
        [-0.42, 0],
        [0.42, 0],
        [0.42, 0.95],
        [0.5, 1.02],
        [0.26, 1.32],
        [0.2, 1.62],
        [0.4, 1.9],
        [0.34, 2.02],
        [-0.42, 2.02],
      ].map((p) => [p[0], p[1]]),
      -0.38,
      0.38,
    );
    b.pop();
    const scr = paint('scr' + names[i], 128, 128, (g, a, h) => {
      g.fillStyle = '#04060c';
      g.fillRect(0, 0, a, h);
      const q = rng(i * 77 + 3);
      g.fillStyle = cc[i];
      for (let n = 0; n < 26; n++) g.fillRect(Math.floor(q() * 16) * 8, Math.floor(q() * 13) * 8 + 16, 7, 7);
      g.fillStyle = '#fff';
      g.fillRect(56, 104, 16, 8);
      fit(g, names[i], a / 2, 10, a * 0.9, 16, F.ov, 800);
    });
    const cg = new THREE.Group();
    cg.position.copy(b.world(cx, 0.02, cz));
    cg.rotation.y = (-s * PI) / 2;
    const c2 = new Builder();
    c2.use(glow('#fff', 1.7, { map: scr }));
    c2.push().t(0, 1.47, 0.245).rx(-0.2);
    c2.pic(0, 0, 0, 0.56, 0.44);
    c2.pop();
    const mq = paint('mq' + names[i], 256, 64, (g2, a, h) => {
      g2.fillStyle = cc[i];
      g2.fillRect(0, 0, a, h);
      g2.fillStyle = '#0a0a14';
      fit(g2, names[i], a / 2, h / 2 + 2, a * 0.92, 44, F.mk);
    });
    c2.use(glow('#fff', 1.5, { map: mq }));
    c2.push().t(0, 1.96, 0.385).rx(-0.4);
    c2.pic(0, 0, 0, 0.7, 0.13);
    c2.pop();
    c2.build(cg);
    w.scene.add(cg);
    const l = w.light(cx - s * 0.75, 1.5, cz, cc[i], 11, 5, { mesh: cg.children[0].children as any, tag: 'cab' });
    l.on = lit;
    const p = b.world(cx - s * 0.95, 1.2, cz);
    w.obj.arc.cabs.push({ l, p, n: names[i] });
    b.solid(cx, 0, cz, 0.95, 2, 0.85);
  }
  b.use(mat('panel'), '#7a5a44');
  b.box(0, 0, -D + 1.3, 3.4, 1.05, 0.6, { solid: true, r: 0.02 });
  b.use(mat(null, { rough: 0.3 }), '#c8b89a');
  b.box(0, 1.05, -D + 1.3, 3.5, 0.05, 0.7);
  board(b, 0, 2.5, -D + 0.34, 2.6, 0.6, 'Prizes', { bg: '#ffd05a', fg: '#1c1838', font: F.mk, frame: null, lit: lit ? 1.1 : 0.4 });
  b.use(mat('metal'), '#7a807a');
  b.box(3.9, 1.1, -D + 0.42, 0.55, 0.8, 0.16, { r: 0.01 });
  w.obj.arc.breaker = b.world(3.9, 1.4, -D + 0.6);
  w.mark('arcin', x, z - 2.2, PI, y)
    .mark('arcback', x, z - 9.8, PI, y)
    .mark('arcdoor', x, z + 2, PI, y)
    .mark('arcmid', x, z - 6, 0, y);
  const cl = w.light(0, 3.2, -4, '#b8a0ff', 34, 11, { tag: 'cab' });
  cl.on = lit;
  const cl2 = w.light(0, 3.2, -9.5, '#ffb890', 38, 11, { tag: 'cab' });
  cl2.on = lit;
  b.pop();
}
