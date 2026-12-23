// What stands about in the hall besides the seats: the organ, the clock, the sky, the work light, two places that have been kept, and the door
// beside the stage. In the Vista people did these things; in the Lyric the same things are there, and the water has had them for thirty-five years.
import * as THREE from 'three';
import { canvasTex } from '../../gfx/textures';
import { halo, Moths } from '../../gfx/fx';
import { glow, mat } from '../../gfx/materials';
import { Builder } from '../../gfx/builder';
import { Door } from '../../kit/int';
import { F, fit, paint } from '../../kit/signs';
import { canvas, clamp, lerp, PI, rng, TAU, V } from '../../core/util';
import type { LightDef, World } from '../../core/world';
import { HALL as H, SEATS, slope, type House } from './plan';
const paintM = () => mat(null, { rough: 0.6, key: 'cinpaint' }),
  enamel = () => mat(null, { rough: 0.32, key: 'cinenamel' }),
  brass = () => mat(null, { rough: 0.3, metal: 0.85, key: 'cinbrass' }),
  iron = () => mat(null, { rough: 0.42, metal: 0.35, key: 'ciniron' }),
  wood = () => mat('wood', { rough: 0.55, bump: 0.5 }),
  plush = () => mat('fabric', { rough: 0.95, bump: 0.7 });
/** middle of the organ on the floor, and the way Mrs. Nyholm looks when she plays: at the picture, over the top of it */
export const ORGAN = { x: 3.35, z: 11.55, yaw: 0.62 };
/** a small theatre organ, bought second-hand from a theater that burned down around it */
export function organ(w: World, b: Builder, h: House, g: THREE.Object3D) {
  const deep = h.deep,
    y = slope(ORGAN.z);
  b.push().t(ORGAN.x, y, ORGAN.z).ry(ORGAN.yaw);
  /* you sit at z = 0 and it stands in front of you, curved like a horseshoe */
  const body = deep ? '#c4b48e' : '#e6d4a6',
    line_ = deep ? '#8f6d3a' : '#b8862f';
  b.use(paintM(), body);
  const shoe = (y0: number, y1: number, r0: number, z0: number, col: string, out = 0) => {
    b.use(paintM(), col);
    const n = 20;
    b.surf(
      n,
      1,
      (u, v) => {
        const a = lerp(-PI * 0.62, PI * 0.62, u);
        return [Math.sin(a) * (r0 + out), lerp(y0, y1, v), z0 + Math.cos(a) * (r0 * 0.74 + out)];
      },
      { flip: true },
    );
    b.surf(n, 1, (u, v) => {
      const a = lerp(-PI * 0.62, PI * 0.62, u),
        q = r0 + out - v * 0.2;
      return [Math.sin(a) * q, y1, z0 + Math.cos(a) * (q * 0.74)];
    });
  };
  shoe(0, 0.94, 0.78, 0.34, body);
  shoe(0.94, 1.0, 0.78, 0.34, line_, 0.02);
  shoe(1.0, 1.24, 0.7, 0.36, body);
  shoe(1.24, 1.29, 0.7, 0.36, line_, 0.02);
  b.use(wood(), '#4a2c1c');
  b.box(0, 0.1, 0.62, 1.2, 0.62, 0.5);
  /* two rows of keys */
  for (const [ky, kz] of [
    [0.74, 0.42],
    [0.83, 0.56],
  ]) {
    b.use(wood(), '#4a2c1c');
    b.box(0, ky - 0.05, kz, 0.98, 0.045, 0.16, { r: 0.006 });
    b.use(enamel(), deep ? '#c9cbb4' : '#f4eeda');
    for (let i = 0; i < 28; i++) b.box(-0.445 + i * 0.033, ky - 0.004, kz - 0.005, 0.031, 0.014, 0.125, { r: 0.003 });
    b.use(enamel(), '#17120f');
    for (let i = 0; i < 27; i++)
      if (i % 7 !== 2 && i % 7 !== 6) b.box(-0.445 + (i + 0.5) * 0.033, ky + 0.006, kz + 0.025, 0.017, 0.016, 0.07, { r: 0.003 });
  }
  /* stops: a rainbow of tongues round the horseshoe. One of them has a strip of tape over it */
  const r = rng(7),
    cols = ['#e8dcc0', '#c23b26', '#e8b43c', '#e8dcc0', '#2f6a5e', '#e8dcc0'];
  for (let i = 0; i < 30; i++) {
    const a = lerp(-1.32, 1.32, i / 29),
      R = 0.58;
    b.push()
      .t(Math.sin(a) * R, 1.03, 0.36 + Math.cos(a) * R * 0.74)
      .ry(a + PI)
      .rx(-0.45 + (r() < 0.3 ? 0.35 : 0));
    b.use(enamel(), i === 11 ? '#d8c69a' : cols[i % 6]);
    b.box(0, 0, 0.02, 0.034, 0.1, 0.011, { r: 0.004 });
    b.pop();
  }
  /* pedals, a bench, a cushion, and beside it a pair of shoes. She plays in her stockings */
  b.use(wood(), '#8a6a44');
  for (let i = 0; i < 11; i++) b.box(-0.35 + i * 0.07, 0.02, 0.3, 0.035, 0.05, 0.5, { r: 0.008 });
  b.use(wood(), '#5a3420');
  b.box(0, 0.5, -0.14, 0.92, 0.045, 0.3, { r: 0.014 });
  for (const s of [1, -1]) b.box(s * 0.4, 0, -0.14, 0.045, 0.5, 0.27, { r: 0.01 });
  b.use(plush(), deep ? '#6f5a7a' : '#7a4a7a');
  b.box(0.0, 0.545, -0.14, 0.46, 0.045, 0.27, { r: 0.02 });
  b.use(enamel(), '#201a1c');
  for (const s of [1, -1]) {
    b.push()
      .t(-0.62 + s * 0.055, 0, -0.16)
      .ry(0.06 * s);
    b.prism(
      [
        [-0.12, 0.05],
        [-0.115, 0.0],
        [-0.075, 0.0],
        [-0.07, 0.036],
        [0.02, 0.012],
        [0.03, 0],
        [0.12, 0],
        [0.13, 0.02],
        [0.06, 0.045],
        [-0.02, 0.05],
        [-0.06, 0.075],
        [-0.12, 0.085],
      ],
      -0.035,
      0.035,
    );
    b.pop();
  }
  /* a lamp with a green hat, for the notes */
  b.use(brass(), '#c8a24e');
  b.tube(
    [
      [0.5, 1.24, 0.62],
      [0.5, 1.42, 0.6],
      [0.42, 1.46, 0.5],
    ],
    0.008,
    6,
  );
  b.use(mat(null, { rough: 0.4, side: THREE.DoubleSide, key: 'cinhat' }), '#2f6a4a');
  b.push()
    .t(0.42, 1.43, 0.48)
    .rz(PI / 2);
  b.surf(12, 1, (u, v) => [Math.cos((u - 0.5) * PI * 1.05) * 0.055 - 0.01, (v - 0.5) * 0.24, Math.sin((u - 0.5) * PI * 1.05) * 0.055]);
  b.pop();
  /* sheet music: one page, turned so often that it has gone round at the corners */
  b.use(mat(null, { map: notesTex(), rough: 0.9, key: 'cinnotes' }), deep ? '#aab4a4' : '#ffffff');
  b.push().t(-0.02, 1.13, 0.77).ry(PI).rx(-0.28);
  b.pic(0, 0, 0, 0.42, 0.29);
  b.pop();
  b.solid(0, 0, 0.62, 1.5, 1.25, 0.72, { nocam: true });
  b.solid(0, 0, -0.14, 0.92, 0.55, 0.3, { nocam: true });
  const p = b.world(0, 0.55, -0.14),
    M = b.M.clone();
  b.pop();
  w.mark(h.id + '.organ', p.x, p.z, ORGAN.yaw, p.y);
  if (!deep) return;
  /* below, somebody is still playing. Nothing can be seen of her but what the keys do */
  const kb = new Builder();
  kb.use(enamel(), '#dfe0c8');
  kb.box(0, 0, 0, 0.031, 0.016, 0.125, { r: 0.003 });
  const n = 9,
    im = new THREE.InstancedMesh(kb.merged(), enamel(), n),
    m = new THREE.Matrix4(),
    down = new Float32Array(n),
    at = Array.from({ length: n }, (_, i) => 3 + i * 2 + (i % 3)),
    rr = rng(112);
  let next = 0,
    hand = 0;
  im.frustumCulled = false;
  g.add(im);
  w.ups.push((dt) => {
    next -= dt;
    if (next < 0) {
      next = rr.pick([0.27, 0.27, 0.54, 0.81]) / 0.7;
      hand = rr.i(0, n - 1);
      down[hand] = 1;
      if (rr() < 0.5) down[(hand + 3) % n] = 1;
      at[hand] = rr.i(1, 26);
    }
    for (let i = 0; i < n; i++) {
      down[i] = Math.max(0, down[i] - dt * 1.6);
      const row = i % 2,
        d = Math.min(1, down[i] * 3);
      m.makeTranslation(-0.445 + at[i] * 0.033, (row ? 0.83 : 0.74) - 0.0035 - 0.009 * d, (row ? 0.56 : 0.42) - 0.0055).premultiply(M);
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
  });
}
const notesTex = () =>
  paint('cinnotesT', 420, 290, (g, W, Hh) => {
    g.fillStyle = '#f0e6c8';
    g.fillRect(0, 0, W, Hh);
    g.fillStyle = '#2a2420';
    fit(g, 'Kindly Remove Your Hats', W / 2, 26, W * 0.8, 24, F.cap);
    fit(g, 'H. Nyholm', W * 0.85, 50, 80, 13, F.ov, 700);
    const r = rng(12);
    for (let s = 0; s < 4; s++) {
      const y = 76 + s * 54;
      g.strokeStyle = 'rgba(40,32,26,.8)';
      g.lineWidth = 1.2;
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.moveTo(24, y + i * 6);
        g.lineTo(W - 24, y + i * 6);
        g.stroke();
      }
      for (let x = 50; x < W - 34; x += r.r(12, 22)) {
        const k = y + r.i(0, 8) * 3;
        g.beginPath();
        g.ellipse(x, k, 4.2, 3, -0.35, 0, TAU);
        g.fill();
        g.fillRect(x + 3.2, k - 19, 1.4, 19);
      }
    }
    g.save();
    g.translate(308, 252);
    g.rotate(-0.1);
    g.fillStyle = '#b8352a';
    fit(g, 'LOUDER for the coughing', 0, 0, 190, 19, F.mk);
    g.restore();
  });
/** the clock over the way out. Both houses have it; Mr. Peltier's father gave it away once and it was carried up the hill in 1951, so there is one below as well, and nobody asks */
export function clock(w: World, h: House, g: THREE.Object3D) {
  const [c, q] = canvas(256, 256),
    t = canvasTex(c),
    R = 0.27,
    set = (hr: number, mn: number) => {
      const k = 128;
      q.fillStyle = h.deep ? '#cfd6c0' : '#efe4c4';
      q.fillRect(0, 0, 256, 256);
      q.fillStyle = '#2a2018';
      for (let i = 0; i < 60; i++) {
        q.save();
        q.translate(k, k);
        q.rotate((i / 60) * TAU);
        q.fillRect(i % 5 ? -1 : -3, -120, i % 5 ? 2 : 6, i % 5 ? 7 : 15);
        q.restore();
      }
      ['12', '3', '6', '9'].forEach((s, i) => fit(q, s, k + Math.sin((i / 4) * TAU) * 88, k - Math.cos((i / 4) * TAU) * 88 + 3, 50, 38, F.cap));
      q.fillStyle = '#7a2f28';
      fit(q, 'compliments of', k, 92, 90, 12, F.ov, 700);
      fit(q, 'PELTIER', k, 108, 100, 20, F.cap);
      q.strokeStyle = '#2a2018';
      q.lineCap = 'round';
      for (const [a, l, lw] of [
        [((hr % 12) + mn / 60) / 12, 56, 11],
        [mn / 60, 92, 7],
      ]) {
        q.lineWidth = lw;
        q.beginPath();
        q.moveTo(k - Math.sin(a * TAU) * 14, k + Math.cos(a * TAU) * 14);
        q.lineTo(k + Math.sin(a * TAU) * l, k - Math.cos(a * TAU) * l);
        q.stroke();
      }
      t.needsUpdate = true;
    };
  h.deep ? set(11, 58) : set(4, 10);
  w.disposables.push(t);
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(R, 32),
    mat(null, { map: t, rough: 0.4, emissive: '#ffe8c0', ei: h.deep ? 0.22 : 0.16, emissiveMap: t, key: 'cinclock' + h.id }),
  );
  m.position.set(h.o.x - 4.44, h.o.y + 3.35, h.o.z + H.stageZ - 0.075);
  m.rotation.y = PI;
  g.add(m);
  return set;
}
export function clockRim(b: Builder) {
  b.push()
    .t(-4.44, 3.35, H.stageZ + 0.0)
    .rx(-PI / 2);
  b.use(brass(), '#b8903f');
  b.lathe(
    0,
    0,
    0,
    [
      [0.33, 0],
      [0.33, 0.06],
      [0.3, 0.09],
      [0.27, 0.075],
      [0.27, 0.02],
    ],
    32,
  );
  b.pop();
}
/** where they are. Not a constellation, though people have found a kettle in it. The two in the middle went up together */
export const STARS: [number, number][] = (() => {
  const r = rng(1951),
    o: [number, number][] = [
      [0.3, 6.2],
      [0.52, 6.34],
    ];
  let k = 0;
  while (o.length < 36 && k++ < 4000) {
    const p: [number, number] = [r.r(-3.5, 3.5), r.r(0.9, 11.8)];
    if (o.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > (o.length < 24 ? 1.05 : 0.8))) o.push(p);
  }
  return o;
})();
/** 36 small bulbs in a painted sky. The man who had the booth before left a ladder mark under every one, a box of bulbs and a note: one a year */
export function stars(w: World, h: House, g: THREE.Object3D): LightDef {
  const b = new Builder(),
    m = glow('#fff0c8', 3.4);
  b.use(m);
  for (const [x, z] of STARS) b.sphere(h.o.x + x, H.H - 0.035, h.o.z + z, 0.026, 0.026, 0.026, 8, 6);
  const q = new THREE.Mesh(b.merged(), m);
  g.add(q);
  const l = w.light(h.o.x, H.H - 0.9, h.o.z + 6.3, '#ffe9c0', 5.5, 13, { tag: h.id + '.stars', on: false, pri: 1.4 });
  l.mesh = q;
  l.k = 0;
  return l;
}
export function starSockets(b: Builder) {
  b.use(brass(), '#a8925c');
  for (const [x, z] of STARS) b.cyl(x, H.H - 0.03, z, 0.02, 0.034, 0.03, 8);
}
/** below, everything that weighs less than water has gone up, and there it is: thirty-five years of popcorn, and it does look like a sky */
export function popcornSky(h: House, g: THREE.Object3D) {
  const k = new Builder(),
    m = mat(null, { rough: 0.95, key: 'cinsky', emissive: '#d8e8c8', ei: 0.16 });
  k.use(m, '#ffffff');
  /* three small lumps grown together. Nobody gets nearer to it than four metres */
  k.box(-0.005, -0.013, 0, 0.018, 0.014, 0.016);
  k.push().t(0.007, -0.004, 0.004).rz(0.6).ry(0.5);
  k.box(0, -0.0085, 0, 0.014, 0.017, 0.014);
  k.pop();
  k.push().t(-0.001, 0.004, -0.007).rx(0.7).ry(-0.4);
  k.box(0, -0.007, 0, 0.012, 0.014, 0.013);
  k.pop();
  const n = 620,
    im = new THREE.InstancedMesh(k.merged(), m, n),
    r = rng(35),
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    /* it drifts together where the ceiling is a little higher, and lies along the edges */
    const s = STARS[r.i(0, 35)],
      far = r() < 0.42,
      x = far ? r.r(-3.95, 3.95) : clamp(s[0] + r.s() * r.s() * 1.3, -3.95, 3.95),
      z = far ? r.r(0.4, 12.4) : clamp(s[1] + r.s() * r.s() * 1.3, 0.3, 12.4),
      q = r.r(0.8, 1.7);
    M.compose(V(h.o.x + x, H.H - 0.012 * q, h.o.z + z), Q.setFromEuler(E.set(r() * 6, r() * 6, r() * 6)), V(q, q, q));
    im.setMatrixAt(i, M);
    c.set(r.pick(['#fff2cf', '#e8dcae', '#f6eecf', '#d8d2ae'])).multiplyScalar(r.r(0.6, 1));
    im.setColorAt(i, c);
  }
  im.computeBoundingSphere();
  g.add(im);
}
/** a bulb on a pole on an empty stage, which burns when everybody has gone home. One moth has found it */
export function workLight(w: World, b: Builder, h: House, g: THREE.Object3D) {
  const x = -1.5,
    z = 13.25,
    y = H.stageY;
  b.use(iron(), '#2a2a2c');
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.4;
    b.bar(x, y + 0.1, z, x + Math.cos(a) * 0.26, y + 0.012, z + Math.sin(a) * 0.26, 0.013, 6);
  }
  b.bar(x, y + 0.05, z, x, y + 1.62, z, 0.015, 8);
  b.cyl(x, y + 1.6, z, 0.028, 0.02, 0.07, 10);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU,
      p: number[][] = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      p.push([x + Math.cos(a) * 0.075 * Math.sin(t * PI * 0.96 + 0.1), y + 1.65 + t * 0.2, z + Math.sin(a) * 0.075 * Math.sin(t * PI * 0.96 + 0.1)]);
    }
    b.tube(p, 0.0025, 4, false);
  }
  /* the cable goes away over the boards the way a cable does */
  b.use(mat(null, { rough: 0.8, key: 'cinblk' }), '#1a1816');
  b.tube(
    [
      [x, y + 0.1, z],
      [x + 0.1, y + 0.008, z + 0.1],
      [x - 0.5, y + 0.008, z + 0.5],
      [x - 1.4, y + 0.008, z + 0.2],
      [x - 2.2, y + 0.008, z + 0.7],
    ],
    0.007,
    5,
  );
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), glow('#ffd9a0', 7));
  bulb.position.copy(b.world(x, y + 1.74, z));
  g.add(bulb);
  const hl = halo('#ffcf94', 1.25, 0.75);
  hl.position.copy(bulb.position);
  g.add(hl);
  const l = w.light(x, y + 1.74, z, '#ffcf98', 13, 17, { tag: h.id + '.work', mesh: bulb, halo: hl, pri: 2.2 });
  const m = new Moths(3, { size: 0.05, glow: 0.4, c: '#ffe8c4' });
  m.centres([bulb.position.clone()], 3);
  g.add(m.mesh);
  w.ups.push((dt) => {
    const u = m.m.uniforms.uOn;
    u.value += clamp((l.on ? 1 : 0) - u.value, -dt * 0.4, dt * 0.25);
    m.mesh.visible = u.value > 0.02;
  });
  return l;
}
/** two seats in the second row from the back that nobody has ever sat in up here. Their neighbours carried them up the hill */
export function kept(b: Builder, seats: number[]) {
  const s = seats.map((i) => SEATS[i]),
    y = s[0].y + 0.86,
    x0 = Math.max(s[0].x, s[1].x) + 0.24,
    x1 = Math.min(s[0].x, s[1].x) - 0.24,
    z = s[0].z + 0.33;
  b.use(plush(), '#a8322c');
  const p: number[][] = [];
  for (let i = 0; i <= 12; i++) p.push([lerp(x0, x1, i / 12), y - 0.24 - 0.06 * Math.sin((i / 12) * PI), z]);
  b.tube(p, 0.011, 6);
  b.use(mat(null, { map: keptTex(), rough: 0.9, key: 'cinkept' }));
  b.push()
    .t((x0 + x1) / 2, y - 0.37, z + 0.014)
    .rz(0.03);
  b.pic(0, 0, 0, 0.24, 0.12);
  b.pop();
  b.push()
    .t((x0 + x1) / 2, y - 0.37, z + 0.012)
    .ry(PI);
  b.pic(0, 0, 0, 0.24, 0.12);
  b.pop();
}
const keptTex = () =>
  paint('cinkeptT', 256, 128, (g, W, Hh) => {
    g.fillStyle = '#efe4c4';
    g.fillRect(0, 0, W, Hh);
    g.strokeStyle = '#7a2f28';
    g.lineWidth = 5;
    g.strokeRect(9, 9, W - 18, Hh - 18);
    g.fillStyle = '#7a2f28';
    fit(g, 'KEPT', W / 2, 48, W * 0.7, 58, F.ov, 800);
    g.fillStyle = '#2a2420';
    fit(g, 'Calloway, 2', W / 2, 96, W * 0.74, 27, F.cp, 700);
  });
/** the door beside the stage. It opens into the yard behind: four steps of dark, and then the story takes over */
export function exit(w: World, b: Builder, h: House) {
  const y = slope(H.exitZ),
    z = H.exitZ - 0.25,
    x = -H.X;
  /* a short passage, so that an open door has something behind it */
  b.use(mat('plaster', { rough: 1 }), h.deep ? '#24403e' : '#4a4038');
  const x1 = x - 1.5,
    q = 0.56;
  b.quad([x - 0.05, y, z + q], [x1, y, z + q], [x1, y + 2.2, z + q], [x - 0.05, y + 2.2, z + q]);
  b.quad([x1, y, z - q], [x - 0.05, y, z - q], [x - 0.05, y + 2.2, z - q], [x1, y + 2.2, z - q]);
  b.quad([x1, y, z + q], [x1, y, z - q], [x1, y + 2.2, z - q], [x1, y + 2.2, z + q]);
  b.quad([x - 0.05, y + 2.2, z + q], [x1, y + 2.2, z + q], [x1, y + 2.2, z - q], [x - 0.05, y + 2.2, z - q]);
  b.use(mat('plank', { rough: 0.9 }), '#4a4038');
  b.quad([x1, y + 0.002, z + q], [x + 0.05, y + 0.002, z + q], [x + 0.05, y + 0.002, z - q], [x1, y + 0.002, z - q]);
  b.solid(x1 - 0.1, y - 1, z, 0.2, 4, 1.4);
  b.solid(x - 0.8, y - 1, z + q + 0.1, 1.5, 4, 0.2);
  b.solid(x - 0.8, y - 1, z - q - 0.1, 1.5, 4, 0.2);
  b.solid(x - 0.7, y - 1, z, 1.7, 1, 1.2);
  const p = b.world(x + 0.03, y, z);
  return new Door(w, p.x, p.y, p.z, PI / 2, { w: 0.94, h: 2.08, col: h.deep ? '#4a5048' : '#5a4a3c', metal: true });
}
