import * as THREE from 'three';
import { World, Env } from '../core/world';
import { mat, glow } from '../gfx/materials';
import { lake } from '../gfx/sky';
import { motes, mist, Moths, halo, pool } from '../gfx/fx';
import { Flora } from '../kit/flora';
import * as X from '../kit/ext';
import { Builder } from '../gfx/builder';
import { board, road, poster, missing, F } from '../kit/signs';
import { E } from '../core/engine';
import { C, clamp, fbm, lerp, noise2, PI, smooth, V, rng } from '../core/util';
export type ShoreV = 'gold' | 'fog' | 'grey' | 'night' | 'dawn';
const ENV: Record<ShoreV, Env> = {
  gold: {
    sky: {
      top: '#3d5f8a',
      mid: '#e8a868',
      low: '#ffb35c',
      sun: [-0.62, 0.17, 0.72],
      sunCol: '#ffd08a',
      sunSize: 1,
      cloud: 0.5,
      high: 0.6,
      cloudCol: '#a8788a',
      cloudLit: '#ffc48a',
    },
    fog: { c: '#c99a7c', sun: '#ffc27a', d: 0.0042, k: 0.05, y: 0, max: 0.86 },
    sun: { c: '#ffb469', i: 4.4, dir: [-0.62, 0.21, 0.72] },
    hemi: { s: '#8aa0c8', g: '#6a5238', i: 0.75 },
    env: 0.5,
    wind: 1.1,
    rim: '#5a4030',
    amb: 'shore',
    post: { stock: 'slide', shafts: 0.9, exposure: 0.96, bloom: 0.5, sat: 1.12, contrast: 1.06, shadow: '#767c92', high: '#96846e', vig: 0.42 },
  },
  fog: {
    sky: { top: '#3c4a54', mid: '#4c5a62', low: '#58666c' },
    fog: { c: '#4e5c64', sun: '#66767c', d: 0.046, k: 0.03, y: 0, max: 0.985 },
    sun: { c: '#a8c0d4', i: 0.8, dir: [0.4, 0.8, -0.3] },
    hemi: { s: '#8ca4b4', g: '#4a5048', i: 1.25 },
    env: 0.6,
    wind: 0.3,
    cold: 0.6,
    wet: 0.45,
    rim: '#34485a',
    amb: 'dead',
    post: { stock: 'night', exposure: 1, bloom: 0.75, sat: 0.92, shadow: '#74868c', high: '#8c8678', vig: 0.6 },
  },
  grey: {
    sky: { top: '#7d8f9c', mid: '#b4bcbc', low: '#d4d0c4', cloud: 1, cloudCol: '#8c9698', cloudLit: '#d8d8d0' },
    fog: { c: '#a4aeae', d: 0.0085, k: 0.05, y: 0, max: 0.93 },
    sun: { c: '#e4e8e4', i: 1.5, dir: [0.4, 0.75, 0.25] },
    hemi: { s: '#c4d0d4', g: '#6e6a58', i: 1.35 },
    env: 0.7,
    wind: 0.9,
    cold: 0.35,
    wet: 0.25,
    rim: '#28343a',
    amb: 'shore',
    post: { stock: 'slide', exposure: 0.92, sat: 0.9, contrast: 1.06, shadow: '#78848a', high: '#8a8478', vig: 0.4 },
  },
  night: {
    sky: {
      top: '#081226',
      mid: '#16283c',
      low: '#28404e',
      stars: 0.7,
      cloud: 0.4,
      cloudCol: '#101a28',
      cloudLit: '#2c4054',
      moon: [0.35, 0.34, 0.84],
      moonI: 1,
    },
    fog: { c: '#1a2c3a', sun: '#3a5466', d: 0.0095, k: 0.05, y: 0, max: 0.94 },
    sun: { c: '#9cc0ea', i: 2.1, dir: [0.35, 0.5, 0.84] },
    hemi: { s: '#4a6a94', g: '#26302c', i: 1.5 },
    env: 0.8,
    wind: 0.7,
    cold: 0.8,
    wet: 0.2,
    rim: '#2c4668',
    amb: 'shorenight',
    post: { stock: 'night', exposure: 1.25, bloom: 0.62, sat: 1.02, shadow: '#6c7c90', high: '#8a8274', vig: 0.55 },
  },
  dawn: {
    sky: {
      top: '#5a7aa4',
      mid: '#e8b4a0',
      low: '#ffd0a0',
      sun: [0.7, 0.1, 0.6],
      sunCol: '#ffd8b0',
      sunSize: 0.8,
      cloud: 0.6,
      high: 0.7,
      cloudCol: '#a88a9c',
      cloudLit: '#ffcfb0',
    },
    fog: { c: '#c8b0ac', sun: '#ffd2a8', d: 0.011, k: 0.09, y: 0, max: 0.92 },
    sun: { c: '#ffc79a', i: 3.2, dir: [0.7, 0.17, 0.6] },
    hemi: { s: '#a4b4d4', g: '#6a5c50', i: 1.0 },
    env: 0.6,
    wind: 0.5,
    cold: 0.9,
    wet: 0.3,
    rim: '#54484c',
    amb: 'shore',
    post: { stock: 'home', shafts: 0.9, exposure: 0.98, bloom: 0.55, sat: 1.05, shadow: '#7c7c90', high: '#908476', vig: 0.4 },
  },
};
/** Old County Road 9. Town is behind you (-z). The lake is ahead (+z). */
export function shore(v: ShoreV): World {
  const w = new World(30),
    b = w.b;
  w.name = 'shore';
  w.env = ENV[v];
  const fog = v === 'fog';
  const night = v === 'night';
  const shoreZ = (x: number) => 2.5 + 3.2 * (fbm(x * 0.05 + 4, 2, 3) - 0.5) * 2 * smooth(3.5, 14, Math.abs(x)) + 0.0006 * x * x;
  // the road keeps its grade straight into the water. In the fog it simply keeps going.
  w.phys.height = (x, z) => {
    const a = Math.abs(x),
      rd = smooth(9, 4.2, a),
      s = shoreZ(x);
    const land = 0.55 + smooth(s + 9, s - 26, z) * 2.2 + (fbm(x * 0.045, z * 0.045, 4) - 0.5) * 2.4 * smooth(5, 16, a) * smooth(s + 2, s - 12, z);
    const bed = -0.28 * (z - s) - 0.05;
    let h = z < s - 3 ? land : lerp(land, bed, smooth(s - 3.4, s + 3, z));
    if (z > s + 3) h = Math.max(bed, -7);
    const rh = fog ? lerp(1.0, -0.5, smooth(-30, 40, z)) : z < -4 ? lerp(0.62, 2.5, smooth(-4, -62, z)) : 0.62 - 0.105 * (z + 4);
    if (fog)
      h =
        rh -
        0.12 +
        (fbm(x * 0.06, z * 0.06, 4) - 0.42) * 2.2 * smooth(5, 18, a) * (Math.hypot(x + 12.5, z - 38) < 9 || Math.hypot(x - 14, z - 50) < 8 ? 0.1 : 1);
    return lerp(h, Math.max(rh, -7), rd);
  };
  w.phys.bounds = [-44, -74, 44, fog ? 66 : night ? 22 : 7.5];
  w.surf = (x, z) => (Math.abs(x) < 3.4 ? 'road' : w.phys.height(x, z) < 0.12 && !fog ? 'water' : z > shoreZ(x) - 5.5 ? 'gravel' : 'leaves');
  const col = C('#fff');
  const g1 = mat('grass'),
    g2 = mat('leaves'),
    g3 = mat('pebbles'),
    g4 = mat('dirt');
  X.terrain(
    w,
    [-58, -84, 58, fog ? 74 : 46],
    2,
    (x, z) => (z > shoreZ(x) - 6.5 && !fog ? g3 : Math.abs(x) < 5.6 ? g4 : fbm(x * 0.11 + 9, z * 0.11, 3) > 0.5 ? g2 : g1),
    (x, z) => {
      const s = shoreZ(x),
        wet = smooth(s - 2.2, s + 0.3, z);
      return col
        .setRGB(1, 1, 1)
        .lerp(C('#8c8576'), wet * 0.6)
        .multiplyScalar(0.85 + 0.35 * noise2(x * 0.3, z * 0.3));
    },
  );
  const rp = [
    [0, -84],
    [0, fog ? 74 : 46],
  ];
  X.strip(w, rp, 6.4, { step: 2, crown: 0.07, m: mat('asphalt', { bump: 0.45 }) });
  X.dashes(w, rp, { col: '#c0993a', len: 2.6, gap: 3.4, w: 0.13 });
  for (const s of [1, -1])
    X.strip(w, rp, 0.1, { m: mat(null, { rough: 0.8, decal: true, key: 'line' }), col: '#c8c2b0', off: s * 2.95, y: 0.06, crown: 0 });
  b.use(mat(null, { rough: 0.9, decal: true, key: 'line' }), '#1c1a18');
  X.guardrail(w, [
    [-3.75, -46],
    [-3.75, -18],
  ]);
  X.guardrail(w, [
    [3.75, -46],
    [3.75, -22],
  ]);
  if (!fog)
    X.guardrail(w, [
      [-3.75, -12],
      [-3.75, 3],
    ]);
  // the end of the road
  if (!fog) {
    X.barricade(b, -1.7, w.phys.height(-1.7, -8.5), -8.5, 0.12, v === 'gold' ? 'Road closed' : 'Road closed');
    X.barricade(b, 2.3, w.phys.height(2.3, -8.1), -8.1, -0.2, '');
  }
  const sg = (x: number, z: number, yaw: number, h: number, f: () => void) => {
    const y = w.phys.height(x, z);
    b.push().t(x, y, z).ry(yaw);
    b.use(mat('wood'), '#7a6c5a');
    for (const s of [0.62, -0.62]) b.box(s, -0.3, -0.06, 0.1, h + 0.3, 0.1);
    f();
    b.solid(0, 0, 0, 1.4, 2, 0.2, { nocam: true });
    b.pop();
  };
  sg(5.5, -27, PI - 0.25, 2.5, () => road(b, 0, 1.95, 0, 1.9, 1.05, ['Old County', 'Road 9']));
  if (!fog)
    sg(5.0, -5.4, PI + 0.35, 1.9, () =>
      board(b, 0, 1.5, 0.02, 1.55, 0.85, 'Road ends', {
        sub: 'in water. 1951',
        bg: '#d9a53a',
        fg: '#1c1712',
        font: F.ov,
        wt: 800,
        frame: '#7a6c5a',
        age: 2,
      }),
    );
  w.obj.signP = V(5.0, w.phys.height(5, -5.4) + 1.35, -5.4);
  w.mark('start', 0.9, -52, 0)
    .mark('end', 0, -5.6, 0)
    .mark('water', 0.4, 0.8, 0)
    .mark('sign', 4.1, -6.5, 0.7)
    .mark('mid', 0, -26, 0)
    .mark('town', 0, -70, 0)
    .mark('ramp', -9.5, -1.5, 0.3);
  // boat launch: gravel lot, dock, flagpole, bait hut
  const lot: [number, number] = [-17, -15];
  X.strip(
    w,
    [
      [-3, -16],
      [-26, -15],
    ],
    11,
    { m: mat('pebbles'), y: 0.05, crown: 0, edge: 1 },
  );
  if (!fog) {
    const ty = w.phys.height(-12, -9);
    b.use(mat('concrete'), '#d8d4c8');
    b.cyl(-12, ty - 0.1, -9, 0.42, 0.42, 0.22, 16);
    b.use(mat(null, { rough: 0.35, metal: 0.5 }), '#dedbd0');
    b.cyl(-12, ty, -9, 0.055, 0.03, 7.4, 10, { solid: true, cap: false });
    b.sphere(-12, ty + 7.45, -9, 0.08, 0.08, 0.08, 10, 8);
    b.use(mat(null, { rough: 0.9 }), '#cfc6ae');
    const rope = new THREE.Group();
    w.obj.flag = V(-12, ty + 1.2, -9);
    w.obj.rope = rope;
    const rb: number[][] = [];
    for (let i = 0; i <= 12; i++) rb.push([-11.93 + 0.05 * Math.sin(i * 1.3), ty + 0.9 + i * 0.52, -8.94 + 0.04 * Math.cos(i * 1.1)]);
    b.tube(rb, 0.009, 4);
    b.use(mat(null, { rough: 0.3, metal: 0.8 }), '#b0aca0');
    b.sphere(-11.9, ty + 1.15, -8.92, 0.03, 0.05, 0.03, 8, 6);
    w.mark('flag', -11, -9.6, -1.2);
    const hx = -23,
      hz = -13,
      hy = w.phys.height(hx, hz);
    X.shed(w, hx, hz, 1.25, { w: 4.4, d: 3.2, h: 2.5, col: '#7f9a92' });
    b.push().t(hx, hy, hz).ry(1.25);
    board(b, 0, 2.95, 1.66, 2.5, 0.56, 'Lund’s Bait', { bg: '#efe2c4', fg: '#a83a2c', sub: 'boats  minnows  coffee' });
    b.pop();
    X.boat(b, -19.5, w.phys.height(-19.5, -7.2) - 0.02, -7.2, 0.5, '#2f6a68');
    X.boat(b, -21.6, w.phys.height(-21.6, -6.6) - 0.02, -6.6, 0.72, '#c8642f');
    X.dock(w, -14, 0.5, 0, 14, 1.8, 0.5);
    w.phys.bounds[3] = Math.max(w.phys.bounds[3], 14);
    X.bench(b, -8.2, w.phys.height(-8.2, -6.6), -6.6, 0.15);
    X.bin(b, -6.8, w.phys.height(-6.8, -7.6), -7.6);
    w.mark('dock', -14, 11, 0).mark('hut', -20.4, -12, -2);
    if (v !== 'gold') {
      sg(-6.2, -14.8, 1.2, 1.9, () => poster(b, 0, 1.45, 0.03, 0.6, 0.8, missing()));
    }
  }
  const pl = [X.pole(w, 7.4, -74, 0.05), X.pole(w, 7.4, -46, -0.03), X.pole(w, 7.4, -20, 0.06)];
  X.wires(w, pl[0], pl[1], 0.8);
  X.wires(w, pl[1], pl[2], 0.9);
  // far shore with the dam's lamps
  if (!fog) {
    const hc = { gold: '#7a6470', grey: '#8a9898', night: '#0c1620', dawn: '#a08c98' }[v as 'gold'];
    X.hills(w, 250, 26, hc, -1.5, 1.5, -2, 3);
    X.hills(w, 200, 13, new THREE.Color(hc).multiplyScalar(0.8).getStyle(), -1.35, 1.35, -2, 8);
    b.use(mat('concrete'), v === 'night' ? '#20282c' : '#a8a498');
    b.push().t(118, -2, 168).ry(-0.62);
    b.box(0, 0, 0, 74, 13, 5);
    for (let i = 0; i < 7; i++) b.box(-33 + i * 11, 0, -3, 1.6, 14.5, 2.4);
    b.pop();
    for (let i = 0; i < 6; i++) {
      const h = halo(i === 5 ? '#ff5a3a' : '#ffd08a', night ? 5 : 2.6, night ? 0.9 : 0.35);
      h.position.set(92 + i * 10, 13.5, 186 - i * 7.2);
      w.scene.add(h);
    }
  }
  // trees: a gap for the lake, thick woods behind
  const f = new Flora(w),
    r = rng(41);
  const clear = (x: number, z: number) => Math.abs(x) < 6.4 || z > shoreZ(x) - 7.5 || (x < -6 && x > -27 && z > -23 && z < -4 && !fog);
  for (let i = 0; i < 116; i++) {
    const x = r.s() * r.r(6.8, 54),
      z = r.r(-82, 0);
    if (clear(x, z)) continue;
    const k = r();
    if (k < 0.42) f.pine(x, z, { h: r.r(9, 17), seed: i });
    else if (k < 0.74) f.birch(x, z, { h: r.r(7, 11), seed: i, bare: v === 'grey' && r() < 0.3 });
    else f.maple(x, z, { h: r.r(7, 11), seed: i });
  }
  f.maple(9.2, -14, { h: 9.5, seed: 3, pal: ['#d9651f', '#e8852a', '#c4481c'] });
  f.birch(-7.2, -22.5, { h: 10, seed: 8 });
  f.grass([-40, -74, 40, 2], 5200, (x, z) => Math.abs(x) < 4.1 || z > shoreZ(x) - 5 || (x < -4 && x > -26 && z > -21 && z < -10));
  f.grass([-8, -74, 8, -2], 1500, (x) => Math.abs(x) < 3.7 || Math.abs(x) > 5.2, undefined, 0.5);
  f.grass([-40, -8, 40, 4], 700, (x, z) => Math.abs(z - (shoreZ(x) - 5)) > 2 || Math.abs(x) < 4.4, ['#a8986a', '#8c8258', '#b8a878'], 0.8, 'weed');
  f.litter([-20, -72, 20, -4], 1900, () => false);
  f.done();
  {
    const rr = rng(8);
    for (let i = 0; i < 70; i++) {
      const x = rr.s() * rr.r(4, 34),
        s = rr.r(0.08, 0.42),
        z = shoreZ(x) + rr.r(-3.4, 2);
      b.use(mat('stone', { bump: 0.6 }), rr.pick(['#a8a69c', '#8c8a84', '#b8b0a0']));
      b.sphere(x, w.phys.height(x, z) + s * 0.15, z, s * rr.r(0.8, 1.3), s * 0.62, s, 9, 6);
    }
  }
  // water
  if (!fog) {
    const L = {
      gold: { deep: '#2a4450', sky: '#e8a878', low: '#ffc07a', glit: '#ffd8a0' },
      grey: { deep: '#4a5c60', sky: '#b4bcbc', low: '#d4d0c4', glit: '#ffffff' },
      night: { deep: '#050c14', sky: '#101e2e', low: '#1e2e3a', glit: '#a8c8f0' },
      dawn: { deep: '#54606e', sky: '#e8b8a8', low: '#ffd4ac', glit: '#ffe4c4' },
    }[v as 'gold'];
    const lk = lake(620, 420, {
      ...L,
      chop: v === 'grey' ? 1.3 : 0.8,
      lamps: night
        ? [
            [96, 12, 182, 1, 0.75, 0.4],
            [112, 12, 170, 1, 0.75, 0.4],
            [130, 12, 158, 1, 0.75, 0.4],
          ]
        : [],
    }) as any;
    lk.position.set(0, 0, 206);
    lk.fit?.(0, 0, 206, w.phys.height);
    w.scene.add(lk);
    w.obj.lake = lk;
  }
  // the drowned town's edge, drifting up out of the fog
  if (fog) {
    X.streetLamp(w, -5, 14, PI / 2, { on: false, dead: true });
    const h = X.house(w, -12.5, 38, PI / 2, {
      seed: 4,
      col: '#b8b49e',
      porch: 'full',
      fl: 2,
      lit: 0,
      ruin: true,
      porchOn: true,
      axis: 'z',
      porchTag: 'lind',
      door: '#5a3a2c',
      swing: true,
      pumpkin: false,
      shut: '#3c4a40',
    });
    w.obj.lind = h;
    w.mark('lind', -6.6, 38, -PI / 2).mark('porchstep', h.step.x, h.step.z, -PI / 2, h.y);
    const sy = w.phys.height(5.2, 22);
    b.push()
      .t(5.2, sy, 22)
      .ry(PI - 0.3);
    b.use(mat('wood'), '#6a6052');
    for (const s of [0.9, -0.9]) b.box(s, -0.3, -0.06, 0.12, 2.6, 0.12);
    b.pop();
    const sgs = [35, 36, '—'].map((n) => {
      const q = new Builder();
      q.t(5.2, sy, 22).ry(PI - 0.3);
      board(q, 0, 1.85, 0.02, 2.3, 1.05, 'Old Marrow', { sub: 'pop. ' + n, bg: '#e8dcbc', fg: '#2a3a34', frame: '#5a4c3a', age: 3 });
      const g = q.build(w.scene);
      g.visible = n === 35;
      return g;
    });
    w.obj.pop = (n: number | string) => {
      [35, 36, '—'].forEach((q, i) => (sgs[i].visible = q === n));
    };
    w.obj.oldsignP = new THREE.Vector3(5.2, sy + 1.85, 22);
    w.mark('oldsign', 3.2, 20.5, 0.8);
    const m = mist(26, [-26, -40, 26, 60], 0.9, 15, '#8aa0a8', 0.2, 3);
    w.scene.add(m);
    X.house(w, 14, 50, -PI / 2, { seed: 9, col: '#a8aa9c', ruin: true, lit: 0, fl: 1, porch: 'half' });
  } else {
    const mc = { gold: ['#ffd0a0', 0.05], grey: ['#d0d8d8', 0.13], night: ['#5a7890', 0.11], dawn: ['#ffe0d0', 0.2] }[v as 'gold'] as [
      string,
      number,
    ];
    w.scene.add(mist(16, [-46, 4, 46, 44], 0.8, 17, mc[0], mc[1], 6));
  }
  if (E.q.dens > 0.4) {
    const lf = motes(110, [24, 9, 24], {
      c: '#d98a3a',
      size: 0.09,
      vel: [0.7, -0.55, 0.25],
      swirl: 0.8,
      kind: 'leaf',
      op: v === 'night' || fog ? 0.35 : 1,
    } as any) as any;
    w.scene.add(lf);
    w.ups.push(() => lf.follow?.(E.cam));
    if (v === 'gold' || v === 'dawn') {
      const du = motes(160, [12, 5, 12], {
        c: '#ffd8a0',
        size: 0.018,
        vel: [0.12, 0.03, 0.1],
        swirl: 0.3,
        add: true,
        kind: 'dot',
        op: 0.55,
      } as any) as any;
      w.scene.add(du);
      w.ups.push(() => du.follow?.(E.cam));
    }
  }
  void Moths;
  void glow;
  void pool;
  void clamp;
  void lot;
  w.build();
  return w;
}
