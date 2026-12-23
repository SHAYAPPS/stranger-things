// The end of the road: Ray's truck with its lamps on, and the old county road going down into the lake as if nobody had told it to stop.
import * as THREE from 'three';
import type { Env, World } from '../../core/world';
import { mat, glow } from '../../gfx/materials';
import { cone, halo, mist, motes, Moths } from '../../gfx/fx';
import { Flora } from '../../kit/flora';
import * as X from '../../kit/ext';
import { carBody } from '../../kit/cars';
import { paint, fit, F, age } from '../../kit/signs';
import { C, fbm, noise2, PI, rng, smooth, V } from '../../core/util';
import { E } from '../../core/engine';
import { still } from './water';

export const NIGHT: Env = {
  sky: {
    top: '#0b1533',
    mid: '#22365c',
    low: '#6a5a78',
    sun: [-0.8, 0.02, 0.6],
    sunCol: '#c86a4a',
    sunSize: 0,
    stars: 0.8,
    cloud: 0.42,
    cloudCol: '#172140',
    cloudLit: '#6a4a62',
    ground: '#070b14',
  },
  fog: { c: '#22304c', sun: '#4a4460', d: 0.016, k: 0.12, y: -0.4, max: 0.9 },
  sun: { c: '#8aa0d8', i: 0.5, dir: [0.5, 0.6, -0.4] },
  hemi: { s: '#4a609a', g: '#20222c', i: 0.62 },
  env: 0.6,
  wet: 0.25,
  wind: 0.4,
  rim: '#33486e',
  amb: 'none',
  post: { exposure: 1.1, bloom: 0.66, sat: 1.06, contrast: 1.06, shadow: '#70809a', high: '#98896a', vig: 0.55 },
};
export const SHORE = 7.2,
  SLOPE = 0.115,
  WATER = -0.42;
export function roadEnd(w: World) {
  const b = w.b,
    r = rng(109);
  w.env = NIGHT;
  const run = (z: number) => -SLOPE * Math.max(0, z - (SHORE + WATER / SLOPE)) * smooth(0, 5, z - 1);
  w.phys.height = (x, z) => {
    const a = Math.abs(x);
    let h = run(z);
    h += (smooth(5, 13, a) * 1.1 - 0.35 * Math.exp(-Math.pow((a - 4.9) * 1.3, 2))) * (1 - 0.55 * smooth(4, 26, z));
    h += (fbm(x * 0.35, z * 0.35, 3) - 0.5) * 0.5 * smooth(4, 7, a);
    return h;
  };
  const col = C('#fff'),
    gr = mat('grass'),
    lv = mat('leaves'),
    peb = mat('pebbles');
  X.terrain(
    w,
    [-32, -16, 32, 44],
    1.6,
    (x, z) => (z > 6 ? peb : fbm(x * 0.14, z * 0.14, 3) > 0.5 ? lv : gr),
    (x, z) => col.setRGB(1, 1, 1).multiplyScalar(0.72 + 0.4 * noise2(x * 0.3, z * 0.3)),
    -0.03,
  );
  const line = [
    [0, -18],
    [0, 40],
  ];
  X.strip(w, line, 7, { m: mat('asphalt', { bump: 0.5 }), y: 0.03, step: 1 });
  X.dashes(w, line, { len: 1.7, gap: 1.7, w: 0.15, col: '#d6b040' });
  for (const s of [1, -1])
    X.strip(
      w,
      [
        [s * 3.18, -18],
        [s * 3.18, 40],
      ],
      0.1,
      { m: mat(null, { rough: 0.8, decal: true, key: 'line' }), col: '#c9c4b4', y: 0.052, crown: 0, edge: 1, step: 1 },
    );
  const wt = still(WATER, [220, 200], { deep: '#03090c', at: [0, SHORE - 1 + 100], bed: [SHORE - 0.2, SLOPE], calm: 0.8, speed: 1.6 });
  w.scene.add(wt.mesh);
  w.obj.water = wt;
  w.obj.mirror = wt.mirror;
  /* the truck stands in the right-hand lane, facing the water */
  const T = [-1.78, 0, -2.35];
  b.push().t(T[0], T[1], T[2]);
  const k = carBody(b, 'wrecker', '#2f5a4a', { lit: false, tail: false });
  for (const q of k.wheels) {
    b.push().t(q[0], q[1], q[2]);
    if (q[0] < 0) b.ry(PI);
    k.wheel(b);
    b.pop();
  }
  /* what a sign painter did to the door in 1977, for a set of brakes */
  const t = paint('title-door', 1024, 420, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    g.lineJoin = 'round';
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.font = `400 248px ${F.cap}`;
    g.save();
    g.translate(W / 2, 176);
    g.rotate(-0.02);
    for (let i = 13; i > 0; i--) {
      g.fillStyle = i > 11 ? '#1a1412' : '#9c3a26';
      g.fillText('R. Maki', i * 0.9, i);
    }
    g.fillStyle = '#f3e3bd';
    g.fillText('R. Maki', 0, 0);
    g.restore();
    g.strokeStyle = '#d9a94a';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(120, 334);
    g.lineTo(350, 334);
    g.moveTo(W - 350, 334);
    g.lineTo(W - 120, 334);
    g.stroke();
    g.fillStyle = '#e8d8b0';
    g.font = `800 58px ${F.ov}`;
    g.fillText('T O W I N G', W / 2, 338);
    /* chips and years */
    g.globalCompositeOperation = 'destination-out';
    const q = rng(77);
    for (let i = 0; i < 190; i++) {
      g.fillStyle = `rgba(0,0,0,${q.r(0.2, 0.9)})`;
      g.beginPath();
      g.ellipse(q() * W, q() * H, q.r(0.6, 5), q.r(0.6, 2.4), q() * 3, 0, 7);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
  });
  t.anisotropy = 8;
  b.use(mat(null, { map: t, rough: 0.5, env: 1.2, transparent: true, decal: true, key: 'title-door' }));
  b.push()
    .t(1.0, 0.905, 0.93)
    .ry(PI / 2);
  b.pic(0, 0, 0, 0.94, 0.386);
  b.pop();
  w.obj.name = V(T[0] + 1.0, 0.92, T[2] + 0.93);
  w.obj.mirrorAt = V(T[0] + 1.1, 1.25, T[2] + 0.96);
  b.pop();
  void fit;
  void age;
  /* its lamps: a beam you could walk on */
  const hz = T[2] + 2.74,
    hy = 0.93;
  w.obj.lamps = [];
  for (const s of [1, -1]) {
    const hx = T[0] + s * 0.757,
      m = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.02), glow('#ffefcf', 9));
    m.position.set(hx, hy, hz);
    w.scene.add(m);
    const hl = halo('#ffe2b0', 1.5, 0.85);
    hl.position.set(hx, hy, hz + 0.06);
    w.scene.add(hl);
    const cn = cone('#ffe0a8', 2.7, 13, 0.3, 0.1);
    cn.position.set(hx, hy, hz + 0.05);
    cn.rotation.x = -PI / 2 + 0.115;
    cn.rotation.z = s * 0.012;
    w.scene.add(cn);
    w.obj.lamps.push(V(hx, hy, hz));
  }
  w.key = { p: V(T[0], hy + 0.1, hz + 0.15), t: V(T[0] + 0.9, -0.75, hz + 9), c: '#ffe3b4', i: 150, ang: 0.52, r: 34 };
  /* the amber lamp on the roof, going round */
  const top = V(T[0], 2.07, T[2] + 0.32),
    bc = halo('#ff9a2e', 1.1, 0.9);
  b.use(glow('#ff9a2e', 5));
  b.cyl(top.x, top.y - 0.07, top.z, 0.1, 0.085, 0.14, 14);
  bc.position.copy(top);
  w.scene.add(bc);
  const am = w.light(0.4, 1.9, T[2] + 0.9, '#ffa040', 5, 7, { halo: bc });
  am.p.set(0.35, 1.75, T[2] + 0.75);
  w.obj.beacon = am;
  const dl = w.light(0, 0, 0, '#ffcf98', 1.7, 4.2, {});
  dl.p.set(0.75, 1.5, T[2] + 2.0);
  const co = w.light(0, 0, 0, '#5a7ad0', 1.4, 5, {});
  co.p.set(0.9, 1.6, T[2] - 0.8);
  /* reeds, birches, the dark of the wood */
  const fl = new Flora(w);
  for (let i = 0; i < 22; i++) {
    const s = i % 2 ? 1 : -1,
      z = -14 + (i >> 1) * 2.9,
      x = s * (7.5 + r() * 7);
    if (r() < 0.55) fl.birch(x, z, { h: r.r(8, 12), seed: i + 5, bare: r() < 0.4 });
    else fl.pine(x + s * 2, z, { h: r.r(9, 16), seed: i + 5 });
  }
  for (let i = 0; i < 24; i++) fl.pine((r() < 0.5 ? 1 : -1) * r.r(15, 30), r.r(-14, 24), { h: r.r(10, 18), seed: i + 50 });
  fl.grass([-9, -6, 9, 12], Math.round(1500 * E.q.dens), (x) => Math.abs(x) < 3.9);
  fl.litter([-4, -6, 4, 7], 220);
  fl.done();
  X.hills(w, 150, 20, '#141f38', -1.3, 1.3, -2, 8);
  const mi = mist(16, [-14, 6, 14, 34], WATER + 0.1, 8, '#5a6c94', 0.26, 9);
  w.scene.add(mi);
  const du = motes(Math.round(260 * E.q.dens), [9, 3.4, 16], { c: '#ffdfa8', size: 0.016, vel: [0.05, 0.02, 0.03], swirl: 0.6, add: true, op: 0.7 });
  du.follow(V(T[0] + 0.8, 0.9, hz + 7));
  w.scene.add(du);
  const mo = new Moths(22, {
    path: [V(T[0], hy, hz + 0.4), V(T[0] + 0.2, 0.7, hz + 4), V(T[0] + 0.7, 0.3, hz + 9)],
    size: 0.05,
    glow: 0.35,
    c: '#ffe6bc',
  });
  w.scene.add(mo.mesh);
  wt.mirror.not.push(mi, du);
  w.obj.look = [2, 2, -4, -1.8, 0.9, 0];
}
