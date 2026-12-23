import * as THREE from 'three';
import { World, Env } from '../core/world';
import { mat, glow } from '../gfx/materials';
import { motes, mist, Moths, halo } from '../gfx/fx';
import { Flora } from '../kit/flora';
import * as X from '../kit/ext';
import * as N from '../kit/int';
import { paint, fit, F, board, poster, missing } from '../kit/signs';
import { carBody, parkedCar } from '../kit/cars';
import { Builder } from '../gfx/builder';
import { tower } from './town';
import { E } from '../core/engine';
import { C, noise2, PI, rng, TAU, V, lerp, smooth } from '../core/util';
export type StationV = 'night' | 'day' | 'final';
const nightSky = {
  top: '#0a1226',
  mid: '#1a2844',
  low: '#33405c',
  stars: 0.6,
  cloud: 0.5,
  cloudCol: '#141c2e',
  cloudLit: '#343c58',
  moon: [0.5, 0.4, 0.75],
  moonI: 0.9,
};
/** cold outside, not in */
const out = (k: number) => (p: { x: number; z: number }) => (Math.abs(p.x) > 7 || Math.abs(p.z) > 4.6 ? k : 0);
const ENV: Record<StationV, Env> = {
  night: {
    interior: true,
    sky: nightSky,
    fog: { c: '#1a2438', sun: '#2c3a54', d: 0.007, max: 0.93 },
    sun: { c: '#8fb0e8', i: 1.3, dir: [0.45, 0.55, 0.7] },
    hemi: { s: '#5c6488', g: '#4a3a30', i: 0.95 },
    env: 0.5,
    wind: 0.7,
    rim: '#3a4060',
    amb: 'station',
    cold: out(0.8),
    post: { stock: 'works', exposure: 1.2, bloom: 0.55, sat: 1.04, shadow: '#6e7890', high: '#928270', vig: 0.5 },
  },
  final: {
    interior: true,
    sky: nightSky,
    fog: { c: '#141c2e', sun: '#2c3a54', d: 0.009, max: 0.95 },
    sun: { c: '#9cbcf0', i: 2.0, dir: [0.45, 0.55, 0.7] },
    hemi: { s: '#4c5c84', g: '#2c2a30', i: 1.4 },
    env: 0.6,
    wind: 1.3,
    rim: '#3a4c70',
    amb: 'station',
    cold: out(1),
    post: { stock: 'works', exposure: 1.25, bloom: 0.55, sat: 1.0, shadow: '#6a7694', high: '#908270', vig: 0.52 },
  },
  day: {
    interior: true,
    sky: { top: '#7a8c9a', mid: '#b4bcbc', low: '#dcd0b8', cloud: 1, cloudCol: '#8c9698', cloudLit: '#e0dccc' },
    fog: { c: '#a8b0ae', d: 0.007, max: 0.92 },
    sun: { c: '#ffe8c8', i: 3.4, dir: [-0.5, 0.55, 0.72] },
    hemi: { s: '#b8c4cc', g: '#8a7458', i: 1.15 },
    env: 0.55,
    wind: 0.9,
    rim: '#3a3830',
    amb: 'station',
    post: { stock: 'works', exposure: 1.0, bloom: 0.42, sat: 1.0, shadow: '#7a8288', high: '#908470', vig: 0.42 },
  },
};
/** WMRW 1310 AM. The booth window looks out (+z) at the car park and its two lamps. */
export function station(v: StationV): World {
  const w = new World(0),
    b = w.b,
    r = rng(1310),
    H = 2.75;
  w.name = 'station';
  w.env = ENV[v];
  const nt = v !== 'day',
    on = v === 'night';
  const gy = -0.16;
  w.phys.height = (x, z) =>
    Math.abs(x) < 7.2 && Math.abs(z) < 4.7
      ? -0.6
      : gy + smooth(24, 60, z) * -5 + smooth(-8, -30, z) * 2 + (Math.abs(x) > 22 ? (Math.abs(x) - 22) * 0.12 : 0);
  w.phys.bounds = [-19, -11, 19, 24];
  w.surf = (_x, z) => (z > 4.6 ? 'road' : 'carpet');
  const pan = mat('panel'),
    pl = mat('plaster'),
    brk = mat('brick'),
    acou = mat(null, {
      rough: 1,
      key: 'acou',
      map: paint('acou', 256, 256, (g, a) => {
        g.fillStyle = '#c0a884';
        g.fillRect(0, 0, a, a);
        for (let i = 0; i < 16; i++)
          for (let j = 0; j < 16; j++) {
            g.fillStyle = 'rgba(60,42,24,.55)';
            g.beginPath();
            g.arc(8 + i * 16, 8 + j * 16, 2.6, 0, 7);
            g.fill();
          }
        g.strokeStyle = 'rgba(60,42,24,.5)';
        g.lineWidth = 3;
        g.strokeRect(0, 0, a, a);
      }),
    });
  (acou as any).map.wrapS = (acou as any).map.wrapT = THREE.RepeatWrapping;
  (acou as any).map.repeat.set(1.6, 1.6);
  const tr = '#d8ccb0';
  N.floor(w, -7, 0.4, -2.4, 4.6, 0, mat('lino'), '#b8a888');
  N.floor(w, -2.4, 0.4, 2.4, 4.6, 0, mat('carpet'), '#7a4a3a');
  N.floor(w, 2.4, 0.4, 7, 4.6, 0, mat('carpet'), '#5a6a5a');
  N.floor(w, -7, -1, 7, 0.4, 0, mat('lino'), '#a89878');
  N.floor(w, -7, -4.6, -0.6, -1, 0, mat('carpet'), '#6a5a4a');
  N.floor(w, -0.6, -4.6, 7, -1, 0, mat('concrete'), '#b8b0a0');
  N.ceil(w, -7, -4.6, 7, 4.6, H, mat('ceiling'), nt ? '#c8c0b0' : '#e8e0d0');
  // outer walls
  N.wall(w, 7, 4.6, 2.4, 4.6, H, {
    in_: pan,
    ic: '#c89a6a',
    out: brk,
    oc: '#e0c8b0',
    trim: tr,
    ops: [{ u: 2.3, w: 2.1, k: 'win', y0: 0.95, y1: 2.1 }],
  });
  N.wall(w, 2.4, 4.6, -2.4, 4.6, H, {
    in_: acou,
    ic: '#ffffff',
    out: brk,
    oc: '#e0c8b0',
    trim: tr,
    ops: [{ u: 2.4, w: 3.7, k: 'win', y0: 1.02, y1: 2.2 }],
  });
  N.wall(w, -2.4, 4.6, -7, 4.6, H, {
    in_: pl,
    ic: '#e0d4b8',
    out: brk,
    oc: '#e0c8b0',
    trim: tr,
    ops: [
      { u: 1.3, w: 1.2, k: 'win', cur: '#c8602f' },
      { u: 3.2, w: 0.96, k: 'door' },
    ],
  });
  N.wall(w, -7, 4.6, -7, -4.6, H, { in_: pl, ic: '#e0d4b8', out: brk, oc: '#e0c8b0', ops: [{ u: 2.2, w: 1.3, k: 'win' }] });
  N.wall(w, 7, -4.6, 7, 4.6, H, { in_: pan, ic: '#c89a6a', out: brk, oc: '#e0c8b0', ops: [{ u: 7, w: 1.4, k: 'win' }] });
  N.wall(w, -7, -4.6, 7, -4.6, H, { in_: pl, ic: '#c8c4b0', out: brk, oc: '#e0c8b0', ops: [{ u: 12.2, w: 0.94, k: 'door' }] });
  // inner walls
  N.wall(w, -7, 0.4, -2.4, 0.4, H, { in_: pl, ic: '#e0d4b8', out: pan, oc: '#d8b088', ops: [{ u: 2.6, w: 1.5, k: 'arch', y1: 2.15 }] });
  N.wall(w, -2.4, 0.4, 2.4, 0.4, H, { in_: acou, out: pan, oc: '#d8b088', ops: [{ u: 1.0, w: 0.94, k: 'door' }] });
  N.wall(w, 2.4, 0.4, 7, 0.4, H, { in_: pan, ic: '#c89a6a', out: pan, oc: '#d8b088', ops: [{ u: 1.2, w: 0.94, k: 'door' }] });
  N.wall(w, -7, -1, -0.6, -1, H, { in_: pan, ic: '#d8b088', out: pl, oc: '#d0c8b0', ops: [{ u: 3.6, w: 1.0, k: 'door' }] });
  N.wall(w, -0.6, -1, 7, -1, H, { in_: pan, ic: '#d8b088', out: pl, oc: '#b8bcae', ops: [{ u: 2.0, w: 1.0, k: 'door' }] });
  N.wall(w, -2.4, 4.6, -2.4, 0.4, H, { in_: acou, out: pl, oc: '#e0d4b8' });
  N.wall(w, 2.4, 4.6, 2.4, 0.4, H, { in_: pan, ic: '#c89a6a', out: acou, oc: '#ffffff', ops: [{ u: 1.75, w: 1.9, k: 'win', y0: 1.05, y1: 2.0 }] });
  N.wall(w, -0.6, -1, -0.6, -4.6, H, { in_: pl, ic: '#b8bcae', out: pl, oc: '#d0c8b0' });
  w.obj.front = new N.Door(w, -5.6, 0, 4.6, 0, { col: '#8c2f24', glass: true, dir: 1 });
  w.obj.back = new N.Door(w, 5.2, 0, -4.6, 0, { metal: true, col: '#5a6a5e', dir: 1 });
  // ---- the booth
  const wood = mat('wood', { rough: 0.5 }),
    blk = mat(null, { rough: 0.5, key: 'iblack' }),
    chrome = mat(null, { rough: 0.2, metal: 0.95 }),
    alu = mat(null, { rough: 0.4, metal: 0.55, key: 'alu' });
  b.push().t(0, 0, 3.95);
  b.use(wood, '#8a5a34');
  b.box(0, 0.7, 0, 4.2, 0.05, 0.86, { r: 0.012 });
  for (const s of [-1.98, -0.8, 0.8, 1.98]) b.box(s, 0, 0.05, 0.05, 0.7, 0.7);
  b.solid(0, 0, 0, 4.3, 0.78, 0.86, { nocam: true });
  b.push().t(0.1, 0.75, 0.0);
  b.use(wood, '#6a3f24');
  for (const s of [1, -1])
    b.prism(
      [
        [-0.34, 0],
        [0.36, 0],
        [0.36, 0.2],
        [-0.34, 0.05],
      ].map((p) => [p[0], p[1]]),
      s * 0.86 - 0.02,
      s * 0.86 + 0.02,
    );
  b.pop(); // side cheeks are rotated in the next push
  b.pop();
  {
    b.push().t(0.1, 0.755, 3.92).rx(-0.22);
    b.use(alu, '#b8b4a4');
    b.box(0, 0.05, 0, 1.7, 0.05, 0.62, { r: 0.012 });
    for (let i = 0; i < 12; i++) {
      const x = -0.74 + i * 0.122;
      b.use(blk, '#1c1a18');
      b.box(x, 0.101, -0.13, 0.014, 0.003, 0.22);
      b.use(mat(null, { rough: 0.4 }), i === 3 || i === 4 ? '#c8402c' : '#e8e0cc');
      b.box(x, 0.103, -0.2 + 0.16 * r(), 0.032, 0.02, 0.05, { r: 0.005 });
      for (let k = 0; k < 3; k++) {
        b.use(blk, ['#2f5a5a', '#8c2f24', '#2a2826'][k]);
        b.cyl(x, 0.1, 0.06 + k * 0.065, 0.016, 0.013, 0.022, 10);
      }
      b.use(glow(i === 3 ? '#ff4a2a' : '#5aff9a', nt ? 3 : 1.2));
      b.box(x, 0.101, -0.265, 0.014, 0.004, 0.01);
    }
    b.pop();
    const vu = paint('vu', 128, 80, (g, a, h) => {
      g.fillStyle = '#ffd890';
      g.fillRect(0, 0, a, h);
      g.strokeStyle = '#3a2410';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(a / 2, h * 1.05, h * 0.78, PI * 1.2, PI * 1.62);
      g.stroke();
      g.strokeStyle = '#c8301c';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(a / 2, h * 1.05, h * 0.78, PI * 1.62, PI * 1.8);
      g.stroke();
      g.fillStyle = '#3a2410';
      g.font = '800 18px Overpass';
      g.textAlign = 'center';
      g.fillText('VU', a / 2, h * 0.7);
    });
    b.push().t(0.1, 0.98, 4.24).rx(-0.12);
    b.use(alu, '#a8a494');
    b.box(0, -0.06, 0.06, 1.7, 0.24, 0.1, { r: 0.01 });
    b.pop();
    w.obj.vu = [] as THREE.Object3D[];
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      g.position.set(-0.45 + i * 0.37, 1.045, 4.236);
      g.rotation.set(0.12, PI, 0);
      const q = new Builder();
      q.use(glow('#ffffff', nt ? 1.5 : 0.9, { map: vu }));
      q.pic(0, 0, 0, 0.21, 0.13);
      q.build(g);
      const nd = new THREE.Mesh(new THREE.PlaneGeometry(0.004, 0.105), new THREE.MeshBasicMaterial({ color: '#1c0e04' }));
      nd.geometry.translate(0, 0.055, 0);
      nd.position.set(0, -0.062, 0.002);
      g.add(nd);
      w.scene.add(g);
      w.obj.vu.push(nd);
    }
    w.obj.vuL = 0.3;
    w.ups.push((_d, t) =>
      w.obj.vu.forEach(
        (n: any, i: number) =>
          (n.rotation.z = 0.75 - 1.5 * Math.min(1, Math.max(0, w.obj.vuL * (0.6 + 0.5 * Math.sin(t * (9 + i * 3.1)) * Math.sin(t * 5.3 + i))))),
      ),
    );
  }
  // receiver: the big dial that hears things
  {
    const t = paint('dialface', 512, 128, (g, a, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#ffdc94');
      q.addColorStop(1, '#f0a850');
      g.fillStyle = q;
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#3a2008';
      g.font = '800 24px Overpass';
      g.textAlign = 'center';
      for (let i = 0; i <= 10; i++) {
        const x = 26 + i * 46;
        g.fillRect(x - 1.5, 62, 3, 26);
        if (i % 2 === 0) g.fillText(String(530 + i * 107), x, 46);
        for (let k = 1; k < 5; k++) g.fillRect(x + k * 9.2, 72, 1.5, 14);
      }
      g.font = '700 18px Overpass';
      g.fillText('kilocycles', a / 2, 112);
    });
    b.push()
      .t(-1.42, 0.75, 4.02)
      .ry(PI + 0.38);
    b.use(wood, '#7a4a2a');
    b.box(0, 0, 0, 0.86, 0.36, 0.34, { r: 0.016 });
    b.use(alu, '#c8c0a8');
    b.box(0, 0.02, 0.172, 0.8, 0.32, 0.012, { r: 0.006 });
    b.use(glow('#ffffff', nt ? 1.35 : 0.8, { map: t }));
    b.pic(0, 0.245, 0.182, 0.7, 0.13);
    b.use(blk, '#2a2420');
    for (const [x, R] of [
      [-0.26, 0.045],
      [-0.1, 0.028],
      [0.0, 0.028],
      [0.1, 0.028],
      [0.27, 0.06],
    ]) {
      b.push()
        .t(x, 0.1, 0.178)
        .rx(PI / 2);
      b.cyl(0, 0, 0, R, R * 0.92, 0.035, 20);
      b.pop();
    }
    b.pop();
    w.obj.recv = V(-1.42, 1.0, 3.9);
    const l = w.light(-1.35, 1.12, 3.62, '#ffb45a', nt ? 3 : 0.6, 2.4, { tag: 'gear' });
    void l;
  }
  {
    b.push()
      .t(1.5, 0.75, 4.08)
      .ry(PI - 0.3);
    b.use(blk, '#2c2a28');
    b.box(0, 0, 0, 0.5, 0.32, 0.32, { r: 0.01 });
    for (let i = 0; i < 3; i++) {
      b.use(alu, '#c8c0a8');
      b.box(-0.15 + i * 0.15, 0.04, 0.162, 0.13, 0.24, 0.01);
      b.use(blk, '#141210');
      b.box(-0.15 + i * 0.15, 0.1, 0.168, 0.1, 0.03, 0.006);
      b.use(glow(['#5aff8a', '#ffb03a', '#ff4a2a'][i], nt ? 2.5 : 1));
      b.box(-0.15 + i * 0.15, 0.055, 0.169, 0.05, 0.02, 0.003);
    }
    b.pop();
  }
  // microphone on its arm
  {
    b.use(chrome, '#c0bcae');
    b.tube(
      [
        [0.95, 0.75, 4.2],
        [0.95, 1.3, 4.18],
        [0.55, 1.5, 3.95],
        [0.12, 1.22, 3.62],
      ],
      0.011,
      7,
      false,
    );
    b.cyl(0.95, 0.75, 4.2, 0.05, 0.045, 0.02, 14);
    b.push()
      .t(0.12, 1.21, 3.6)
      .rx(PI / 2 - 0.2);
    b.use(mat(null, { rough: 0.35, metal: 0.8 }), '#a8a49a');
    b.cyl(0, -0.08, 0, 0.032, 0.036, 0.13, 16);
    b.use(blk, '#23211f');
    b.sphere(0, 0.075, 0, 0.044, 0.05, 0.044, 14, 10);
    b.pop();
    w.obj.mic = V(0.12, 1.21, 3.58);
  }
  // turntables down the left wall, carts and a tape machine on the right
  {
    b.push()
      .t(-1.98, 0, 2.0)
      .ry(PI / 2);
    b.use(wood, '#8a5a34');
    b.box(0, 0, 0, 1.7, 0.74, 0.62, { solid: { nocam: true } });
    for (const s of [-0.42, 0.42]) {
      b.use(alu, '#c0baa8');
      b.box(s, 0.74, 0, 0.5, 0.05, 0.44, { r: 0.012 });
      b.use(blk, '#171513');
      b.cyl(s - 0.04, 0.79, 0, 0.165, 0.165, 0.014, 36);
      b.use(mat(null, { rough: 0.8 }), s < 0 ? '#d9782a' : '#7fb8ae');
      b.cyl(s - 0.04, 0.804, 0, 0.052, 0.052, 0.002, 20);
      b.use(chrome, '#c8c4b8');
      b.cyl(s + 0.19, 0.79, -0.14, 0.022, 0.022, 0.05, 10);
      b.bar(s + 0.19, 0.835, -0.14, s + 0.1, 0.82, 0.09, 0.006, 6);
    }
    b.pop();
    N.shelf(w, [2.14, 0, 0.95, -PI / 2], 0.9, 2.0, { n: 5, kind: 'reels', seed: 4 });
    b.push()
      .t(-2.27, 1.42, 1.7)
      .ry(PI / 2);
    b.use(alu, '#a8a494');
    b.box(0, 0, 0, 0.62, 0.56, 0.12, { r: 0.012 });
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.15, 0.36, 0.065)
        .rx(PI / 2);
      b.use(mat(null, { rough: 0.35, metal: 0.4 }), '#c8c0a8');
      b.cyl(0, 0, 0, 0.125, 0.125, 0.012, 28);
      b.use(blk, '#3a2a1c');
      b.cyl(0, 0.011, 0, s > 0 ? 0.1 : 0.065, s > 0 ? 0.1 : 0.065, 0.006, 24);
      b.pop();
    }
    b.pop();
  }
  N.swivel(w, [0.05, 0, 3.05, 0], '#6a2f24');
  N.clock(w, [2.28, 2.3, 3.0, -PI / 2], v === 'final' ? 1 : v === 'night' ? 11 : 4, v === 'final' ? 0 : v === 'night' ? 58 : 10, 0.17, '#23211f');
  {
    b.push()
      .t(2.3, 2.28, 2.2)
      .ry(-PI / 2);
    b.use(blk, '#1c1a18');
    b.box(0, 0, 0, 0.62, 0.22, 0.09, { r: 0.012 });
    const t = paint('onair', 256, 88, (g, a, h) => {
      g.fillStyle = '#5a0c06';
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#ffe4d0';
      fit(g, 'On air', a / 2, h / 2 + 4, a * 0.84, 62, F.cap);
    });
    const q = new Builder();
    q.M.copy(b.M);
    q.use(glow('#ff9a80', 1.9, { map: t }));
    q.pic(0, 0.11, 0.047, 0.56, 0.18);
    const g = q.build(w.scene);
    b.pop();
    const l = w.light(1.95, 2.3, 2.2, '#ff4a34', 5, 3.4, { mesh: g.children as any, tag: 'onair' });
    l.on = on;
    w.obj.onair = l;
  }
  {
    b.push()
      .t(-2.31, 1.7, 3.35)
      .ry(PI / 2);
    const t = paint('nsig', 240, 330, (g, a, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#141c34');
      q.addColorStop(1, '#5a2f4a');
      g.fillStyle = q;
      g.fillRect(0, 0, a, h);
      g.strokeStyle = '#ffb454';
      for (let i = 0; i < 6; i++) {
        g.lineWidth = 5;
        g.beginPath();
        g.arc(a / 2, h * 0.52, 14 + i * 16, -2.6, -0.54);
        g.stroke();
      }
      g.fillStyle = '#e8dcc0';
      g.fillRect(a / 2 - 3, h * 0.5, 6, h * 0.22);
      fit(g, 'Dead Air', a / 2, h * 0.14, a * 0.86, 46, F.cap);
      fit(g, 'with Vic Sorensen', a / 2, h * 0.79, a * 0.86, 24, F.ov, 700);
      fit(g, 'midnight to six on 1310', a / 2, h * 0.88, a * 0.8, 18, F.ov, 600);
    });
    poster(b, 0, 0, 0, 0.5, 0.68, t);
    b.pop();
  }
  // ---- live room: the kids' place
  N.couch(w, [6.2, 0, 1.9, -PI / 2], 2, '#5a6a7a');
  N.rug(w, [4.6, 0, 2.4, 0], 2.6, 2.2, '#7a3a2c', '#d8b070', '#2f4a52');
  N.table(w, [4.4, 0, 3.35, 0], 1.9, 0.95, 0.74, '#a8784a');
  w.obj.table = V(4.4, 0.75, 3.35);
  for (const [x, z, a] of [
    [4.0, 2.5, 0.1],
    [4.95, 2.55, -0.2],
    [3.1, 3.4, PI / 2],
  ])
    N.chair(w, [x, 0, z, a], '#a8784a');
  {
    const t = paint('map', 720, 512, (g, a, h) => {
      g.fillStyle = '#e8dcb8';
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#9ac0c4';
      g.beginPath();
      g.moveTo(0, h);
      g.lineTo(0, h * 0.52);
      for (let i = 0; i <= 30; i++) g.lineTo((i * a) / 30, h * 0.5 + 22 * Math.sin(i * 0.5) + 14 * noise2(i * 0.6, 2));
      g.lineTo(a, h);
      g.fill();
      g.strokeStyle = '#8a5a34';
      g.lineWidth = 5;
      for (const l of [
        [
          [0, 0.42],
          [1, 0.42],
        ],
        [
          [0.1, 0.22],
          [0.86, 0.22],
        ],
        [
          [0.16, 0],
          [0.16, 0.42],
        ],
        [
          [0.8, 0],
          [0.8, 0.42],
        ],
        [
          [0.92, 0.42],
          [0.62, 0.95],
        ],
      ]) {
        g.beginPath();
        l.forEach(([x, y], i) => (i ? g.lineTo(x * a, y * h) : g.moveTo(x * a, y * h)));
        g.stroke();
      }
      g.strokeStyle = 'rgba(90,60,30,.35)';
      g.lineWidth = 1.4;
      for (let k = 0; k < 7; k++) {
        g.beginPath();
        for (let i = 0; i <= 40; i++) {
          const x = (i * a) / 40,
            y = h * 0.62 + k * 24 + 24 * Math.sin(i * 0.22 + k * 0.3);
          i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      }
      g.fillStyle = '#3a2c1c';
      fit(g, 'Marrow', a * 0.48, h * 0.12, 260, 40, F.cap);
      fit(g, 'Lake Marrow', a * 0.4, h * 0.82, 260, 32, F.cap);
      g.fillStyle = '#a8301c';
      for (const [x, y] of [
        [0.12, 0.09],
        [0.8, 0.22],
        [0.34, 0.45],
      ]) {
        g.beginPath();
        g.arc(x * a, y * h, 8, 0, 7);
        g.fill();
      }
    });
    b.use(mat(null, { map: t, rough: 0.9, decal: true, key: 'map' }));
    b.quad([3.62, 0.752, 3.75], [4.92, 0.752, 3.72], [4.9, 0.752, 2.95], [3.6, 0.752, 2.98], [0, 0, 1, 0, 1, 1, 0, 1]);
    w.obj.mapTex = t;
  }
  {
    b.push()
      .t(6.905, 1.5, 3.7)
      .ry(-PI / 2);
    b.use(mat('wood'), '#8a5a34');
    b.box(0, -0.52, -0.02, 1.5, 1.04, 0.03);
    const t =
      v === 'day'
        ? paint('rulesB', 640, 440, (g, a, h) => {
            chalk(g, a, h);
            g.fillStyle = '#e8e4d8';
            ['1  It counts us.', '2  Warm lights lie.', '3  It hates bells.', '4  Don’t sit down.'].forEach((l, i) => {
              g.font = '44px "Permanent Marker"';
              g.textAlign = 'left';
              g.fillText(l, 50, 92 + i * 92);
            });
          })
        : paint('blankB', 640, 440, (g, a, h) => {
            chalk(g, a, h);
            g.fillStyle = 'rgba(232,228,216,.75)';
            g.font = '34px "Permanent Marker"';
            g.fillText('Tue: Loon Hour, 9 to 10', 40, 90);
            g.fillText('Thu: polka (sorry)', 40, 150);
            g.fillText('Sat: request line', 40, 210);
          });
    b.use(mat(null, { map: t, rough: 0.95, key: 'cb' + v }));
    b.pic(0, 0, 0.0, 1.4, 0.94);
    b.pop();
    w.obj.board = V(6.7, 1.4, 3.7);
  }
  {
    b.use(mat('kraft'));
    for (const [x, y, z, a] of [
      [2.9, 0, 1.0, 0.2],
      [2.85, 0.34, 1.02, -0.1],
      [3.4, 0, 0.75, 0.5],
    ])
      N.crate(b, x, y, z, a);
    w.obj.parts = V(3.0, 0.8, 1.1);
    b.use(mat('fabric', { rough: 1 }), '#a83a2c');
    b.box(6.3, 0.52, 1.25, 0.7, 0.08, 0.5, { r: 0.03 });
    b.use(mat(null, { rough: 0.35, metal: 0.4 }), '#4a5a5a');
    b.box(4.95, 0.755, 3.62, 0.09, 0.2, 0.05, { r: 0.008 });
    b.bar(4.97, 0.95, 3.62, 4.97, 1.3, 3.62, 0.003, 4);
    N.paper(b, 5.12, 0.752, 3.15, 0.3);
    N.paper(b, 4.98, 0.754, 3.2, -0.2);
    b.use(chrome, '#c0bcae');
    b.cyl(3.0, 0, 2.2, 0.14, 0.13, 0.03, 16);
    b.cyl(3.0, 0, 2.2, 0.012, 0.012, 1.35, 8);
    b.push().t(3.0, 1.35, 2.2).rx(-0.5);
    b.use(blk, '#23211f');
    b.sphere(0, 0.06, 0, 0.035, 0.045, 0.035, 12, 8);
    b.pop();
    N.shelf(w, [6.7, 0, 0.75, -PI / 2], 0.5, 1.5, { n: 4, kind: 'books', seed: 8 });
  }
  // ---- lobby
  N.couch(w, [-6.35, 0, 1.6, PI / 2], 1.9, '#8a5a3a');
  N.table(w, [-5.2, 0, 1.6, PI / 2], 1.0, 0.5, 0.38, '#8a5a34');
  N.books(b, -5.2, 0.38, 1.5, 3, 7);
  {
    b.push()
      .t(-2.86, 0, 1.3)
      .ry(-PI / 2);
    b.use(mat(null, { rough: 0.35, key: 'fridge' }), '#a83a2c');
    b.box(0, 0, 0, 0.8, 1.7, 0.66, { r: 0.03, solid: { nocam: true } });
    const t = paint('vend', 256, 512, (g, a, h) => {
      g.fillStyle = '#efe2c4';
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#a83a2c';
      g.fillRect(0, h * 0.4, a, h * 0.26);
      g.fillStyle = '#efe2c4';
      fit(g, 'Loon Pop', a / 2, h * 0.53, a * 0.88, 74, F.cap);
      g.fillStyle = '#a83a2c';
      fit(g, 'ice cold  35c', a / 2, h * 0.74, a * 0.8, 34, F.ov, 800);
    });
    const q = new Builder();
    q.M.copy(b.M);
    q.use(glow('#fff4e0', nt ? 1.1 : 0.7, { map: t }));
    q.pic(0, 1.02, 0.336, 0.66, 1.2);
    const g = q.build(w.scene);
    b.pop();
    const l = w.light(-3.4, 1.1, 1.3, '#ffd8b8', 6, 4, { mesh: g.children as any, tag: 'gear' });
    l.on = v !== 'final';
  }
  {
    b.push()
      .t(-6.9, 1.55, 3.6)
      .ry(PI / 2);
    poster(b, 0, 0, 0, 0.5, 0.66, missing());
    b.pop();
  }
  N.picture(w, [-4.4, 1.7, 0.5, 0], 0.7, 0.5, 'founder', (g, a, h) => {
    g.fillStyle = '#c8b48a';
    g.fillRect(0, 0, a, h);
    g.fillStyle = '#5a4a34';
    g.fillRect(a * 0.1, h * 0.55, a * 0.8, h * 0.3);
    g.beginPath();
    g.moveTo(a * 0.7, h * 0.55);
    g.lineTo(a * 0.74, h * 0.08);
    g.lineTo(a * 0.78, h * 0.55);
    g.fill();
  });
  // ---- records and racks
  for (let i = 0; i < 3; i++) N.shelf(w, [-6.2 + i * 1.5, 0, -3.6, PI / 2], 1.7, 2.1, { n: 6, kind: 'records', seed: 20 + i, D: 0.34 });
  N.shelf(w, [-4.2, 0, -4.4, 0], 5.2, 2.2, { n: 6, kind: 'records', seed: 31, D: 0.32 });
  N.shelf(w, [-0.8, 0, -2.8, -PI / 2], 2.6, 2.1, { n: 6, kind: 'reels', seed: 41 });
  for (let i = 0; i < 6; i++) N.rack(w, [0.2 + i * 0.6, 0, -4.2, 0], 2.1, { seed: i + 3 });
  N.table(w, [6.3, 0, -2.6, -PI / 2], 1.7, 0.7, 0.86, '#8a7050');
  N.crate(b, 6.3, 0.86, -3.1, 0.3, 0.4, 0.26);
  {
    b.push().t(3.0, 1.0, -1.1).ry(PI);
    b.use(mat('metal'), '#6a746a');
    b.box(0, 0, 0, 0.6, 0.9, 0.14, { r: 0.012 });
    b.use(mat('metal'), '#7c867c');
    b.box(0, 0.04, 0.075, 0.52, 0.82, 0.012, { r: 0.006 });
    b.use(chrome, '#b8b4a8');
    b.box(0.2, 0.42, 0.09, 0.03, 0.09, 0.02);
    b.pop();
    w.obj.breaker = V(3.0, 1.35, -1.4);
  }
  N.wallphone(w, [-6.9, 1.42, -0.35, PI / 2], '#2a2826');
  // ---- light
  const cl = N.lamp(w, [0, H, 2.2, 0], 'ceil', { on, i: 7, r: 5.5, drop: 0.25, shade: '#8c2f24', tag: 'in' });
  void cl;
  N.lamp(w, [1.12, 0.75, 3.72, PI * 0.82], 'desk', { on: on || v === 'day', i: 7, r: 4, tag: 'desk' });
  N.lamp(w, [6.45, 0, 3.1, 0], 'floor', { on, i: 17, r: 7, shade: '#d8a860', tag: 'in' });
  N.lamp(w, [4.3, H, 3.3, 0], 'ceil', { on, i: 14, r: 6, drop: 0.7, shade: '#2f5a4a', tag: 'in' });
  N.tube(w, -4.7, H, 2.6, 0, { on: on || v === 'day', tag: 'in', fl: 'tube', i: 13 });
  N.tube(w, 0.5, H, -0.3, 0, { on: on || v === 'day', tag: 'in', i: 10 });
  N.tube(w, 3.2, H, -2.8, 0, { on: on || v === 'day', tag: 'in', i: 13 });
  N.lamp(w, [-3.8, H, -2.6, 0], 'bare', { on, i: 11, r: 6, drop: 0.4, tag: 'in' });
  if (v === 'final') {
    const em = w.light(-1.6, 2.35, 0.62, '#ff6a3a', 6, 5, { tag: 'emerg' });
    b.use(blk, '#8c2f24');
    b.box(-0.4, 2.3, 0.52, 0.26, 0.14, 0.08);
    void em;
    w.light(0, 1.5, 3.9, '#7a9cd8', 5, 5, { tag: 'moonin' });
  }
  if (v === 'day') {
    w.light(0, 1.7, 3.9, '#fff0d8', 9, 6);
    w.light(4.7, 1.8, 3.6, '#fff0d8', 12, 6.5);
    w.light(-4.6, 1.8, 3.5, '#fff0d8', 10, 6);
  }
  // ---- outside
  const A = mat('asphalt', { bump: 0.45 }),
    g = mat('grass');
  X.terrain(
    w,
    [-60, -40, 60, 74],
    4,
    (x, z) => (z > 5 && z < 23 && Math.abs(x) < 17 ? A : g),
    (x, z) => C('#fff').multiplyScalar(0.85 + 0.3 * noise2(x * 0.3, z * 0.3)),
    -0.02,
  );
  X.strip(
    w,
    [
      [-19, 14],
      [19, 14],
    ],
    17,
    { m: A, y: 0.03, crown: 0 },
  );
  X.strip(
    w,
    [
      [10, 22],
      [16, 46],
      [30, 74],
    ],
    6,
    { m: A, y: 0.05 },
  );
  b.use(mat(null, { rough: 0.8, decal: true, key: 'line' }), '#d8d2bc');
  for (let i = 0; i < 9; i++) b.box(-12 + i * 3, gy + 0.045, 9.2, 0.1, 0.006, 4.6);
  N.floor(w, -7.6, 4.6, 7.6, 6.2, -0.03, mat('concrete'), '#d8d2c4');
  b.use(mat('concrete'), '#c8c2b4');
  b.box(0, -0.4, 5.42, 15.2, 0.36, 1.62);
  b.box(0, H, 0, 14.6, 0.3, 9.8);
  b.use(mat('brick'), '#c8a890');
  b.box(0, H + 0.3, 4.75, 14.6, 0.55, 0.16);
  board(b, 0, H + 1.35, 4.8, 5, 1.2, 'WMRW', { sub: '1310 on your dial', bg: '#1c2f3c', fg: '#ffb454', lit: v === 'final' ? 0.1 : nt ? 1.4 : 0.7 });
  const l1 = X.streetLamp(w, -7.6, 12.6, 0, { on: nt && v !== 'final', y: gy, tag: 'lot' }),
    l2 = X.streetLamp(w, 8.2, 13.4, 0, { on: nt && v !== 'final', y: gy, tag: 'lot' });
  w.obj.lot = [l1, l2];
  w.mark('lamp3', 1.4, 18.6, PI, gy);
  if (nt) {
    const mo = new Moths(40, { path: 0.55, size: 0.055, glow: 0.8, c: '#ffe2b0' } as any) as any;
    mo.centres([l1.p, l2.p], 20);
    w.scene.add(mo.mesh);
    w.obj.moths = mo;
    if (v === 'final') mo.mesh.visible = false;
  }
  {
    const vb = new Builder(w.phys);
    vb.push()
      .t(-3.2, gy + 0.03, 10.4)
      .ry(PI);
    carBody(vb, 'van', '#efe2c4', {});
    vb.pop();
    const vg = vb.build(w.scene);
    w.obj.van = vg;
    w.phys.box(-3.2, 10.4, 2, 4.9, -1, 2.2);
  }
  if (v !== 'final') parkedCar(b, 'hatch', '#c8842c', 5.6, gy + 0.03, 9.4, 0.04);
  if (v === 'day') w.obj.van.visible = true;
  tower(w, -15.4, 17.4, 32);
  X.pole(w, 15.6, 6, 0.4);
  const f = new Flora(w);
  for (let i = 0; i < 44; i++) {
    const a = r() * TAU,
      R = r.r(25, 48),
      x = Math.cos(a) * R,
      z = 12 + Math.sin(a) * R;
    if (z > 22 && Math.abs(x - 14) < 9) continue;
    if (r() < 0.6) f.pine(x, z, { h: r.r(9, 16), seed: i });
    else f.maple(x, z, { h: r.r(7, 10), seed: i });
  }
  f.hedge(-11, 5.4, -8, 5.4, 0.9);
  f.grass([-22, -11, 22, -5], 500, () => false);
  f.litter([-17, 5, 17, 23], 480, () => false);
  f.done();
  if (nt)
    for (let i = 0; i < 26; i++) {
      const h = halo(r.pick(['#ffc070', '#ffd8a0', '#a8c8ff']), r.r(0.7, 1.7), v === 'final' ? 0 : 0.7);
      h.position.set(r.r(-60, 60), r.r(-7, -2), r.r(80, 120));
      w.scene.add(h);
      (w.obj.townL ||= []).push(h);
    }
  X.hills(w, 200, 22, nt ? '#121a2c' : '#8a969a', -0.2, 3.4, -8, 7);
  w.scene.add(mist(12, [-30, 8, 30, 50], 0.4, 14, nt ? '#50648a' : '#d0d4cc', 0.09, 5));
  {
    const d = motes(60, [6, 2.4, 5], {
      c: '#ffe0b0',
      size: 0.01,
      vel: [0.02, 0.01, 0.02],
      swirl: 0.2,
      add: true,
      kind: 'dot',
      op: 0.22,
    } as any) as any;
    w.scene.add(d);
    w.ups.push(() => d.follow?.(E.cam));
  }
  w.mark('door', -5.6, 5.4, PI, -0.03)
    .mark('lobby', -4.9, 3.2, PI, 0)
    .mark('hallL', -4.4, -0.3, PI / 2, 0)
    .mark('hallR', 3.6, -0.3, -PI / 2, 0)
    .mark('chair', 0.05, 3.02, 0, 0)
    .mark('booth', -0.9, 1.4, 0, 0)
    .mark('boothL', -1.1, 3.0, 0, 0)
    .mark('window', 0.9, 3.0, 0, 0)
    .mark('live', 4.4, 1.5, 0, 0)
    .mark('table', 4.4, 2.6, 0, 0)
    .mark('tableL', 3.2, 3.0, PI / 2, 0)
    .mark('tableR', 5.5, 2.9, -PI / 2, 0)
    .mark('board', 6.1, 3.7, PI / 2, 0)
    .mark('parts', 3.3, 1.35, -PI / 2, 0)
    .mark('couch', 6.0, 2.2, -PI / 2, 0)
    .mark('lib', -3.2, -2.2, PI, 0)
    .mark('rack', 2.2, -3.3, PI, 0)
    .mark('breaker', 3.0, -1.8, 0, 0)
    .mark('back', 5.2, -3.8, PI, 0)
    .mark('backout', 5.2, -6, 0, gy)
    .mark('lot', 0, 8.6, PI, gy)
    .mark('van', -4.8, 10.8, PI / 2, gy);
  void lerp;
  w.build();
  return w;
}
export function chalk(g: CanvasRenderingContext2D, a: number, h: number, c = '#2c3f38') {
  g.fillStyle = c;
  g.fillRect(0, 0, a, h);
  const r = rng(5);
  for (let i = 0; i < 60; i++) {
    g.strokeStyle = `rgba(220,230,222,${0.012 + r() * 0.03})`;
    g.lineWidth = 12 + r() * 34;
    g.beginPath();
    const x = r() * a,
      y = r() * h;
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 260, y + (r() - 0.5) * 60);
    g.stroke();
  }
}
