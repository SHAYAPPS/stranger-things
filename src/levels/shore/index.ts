import * as THREE from 'three';
import { World, Env } from '../../core/world';
import { mat } from '../../gfx/materials';
import { motes, mist, halo } from '../../gfx/fx';
import { Flora } from '../../kit/flora';
import * as X from '../../kit/ext';
import { board, road as roadSign, poster, missing, F } from '../../kit/signs';
import { E } from '../../core/engine';
import { fbm, PI, V, rng } from '../../core/util';
import { pack } from '../oldtown/common';
import { height, land, lined, shoreZ, stones } from './ground';
import { boats, fence, flag, gauge, hut, reeds, road, rod, slow, wrack } from './edge';
import { sign } from './art';
import { search } from './search';
import { lakeRoad } from './fog';
import { walked } from './road';
import { water } from './water';
export { shoreLife } from './life';
/** gold: Monday at half past five. fog: the same road going on under the lake. grey: Tuesday morning, the search. night, dawn: as they say */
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
      cloudCol: '#a88a9c',
      cloudLit: '#ffcfb0',
    },
    fog: { c: '#c8b0ac', sun: '#ffd2a8', d: 0.011, k: 0.09, y: 0, max: 0.92 },
    sun: { c: '#ffc79a', i: 3.2, dir: [0.7, 0.17, 0.6] },
    hemi: { s: '#a4b4d4', g: '#6a5c50', i: 1.0 },
    env: 0.6,
    wind: 0.5,
    wet: 0.3,
    rim: '#54484c',
    amb: 'shore',
    post: { stock: 'home', shafts: 0.9, exposure: 0.98, bloom: 0.55, sat: 1.05, shadow: '#7c7c90', high: '#908476', vig: 0.4 },
  },
};
// what the picture makes of it: breath in the cold (0 to 1), thin cloud very high up
for (const [v, cold] of [
  ['fog', 0.6],
  ['grey', 0.35],
  ['night', 0.8],
  ['dawn', 0.9],
] as [ShoreV, number][])
  Object.assign(ENV[v], { cold });
Object.assign(ENV.gold.sky!, { high: 0.6 });
Object.assign(ENV.dawn.sky!, { high: 0.7 });
/** Old County Road 9. Town is behind you (-z). The lake is ahead (+z), nine feet lower than it ought to be. */
export function shore(v: ShoreV): World {
  const w = new World(30),
    b = w.b;
  w.name = 'shore';
  w.env = ENV[v];
  const fog = v === 'fog',
    night = v === 'night';
  w.phys.height = height(fog);
  w.phys.bounds = [-44, -74, 44, fog ? 66 : night ? 22 : 14];
  w.surf = (x, z) => (Math.abs(x) < 3.4 ? 'road' : w.phys.height(x, z) < 0.12 && !fog ? 'water' : z > shoreZ(x) - 9 ? 'gravel' : 'leaves');
  w.mark('start', 0.9, -52, 0)
    .mark('end', 0, -5.6, 0)
    .mark('water', 0.4, 0.8, 0)
    .mark('sign', 4.1, -6.5, 0.7)
    .mark('mid', 0, -26, 0)
    .mark('town', 0, -70, 0)
    .mark('ramp', -9.5, -1.5, 0.3);
  /* the ground and the road */
  land(w, v);
  const rp = [
      [0, -84],
      [0, fog ? 74 : 40],
    ],
    paint = mat(null, { rough: 0.8, decal: true, key: 'line' }),
    cast = b.cast;
  b.cast = false;
  X.strip(w, rp, 6.4, { step: 2, crown: 0.07, m: lined('asphalt', { bump: 0.45 }) });
  X.dashes(w, rp, { col: '#c0993a', len: 2.6, gap: 3.4, w: 0.13 });
  for (const s of [1, -1]) X.strip(w, rp, 0.1, { m: paint, col: '#c8c2b0', off: s * 2.95, y: 0.06, crown: 0 });
  // the boat launch: a gravel lot
  X.strip(
    w,
    [
      [-3, -16],
      [-26, -15],
    ],
    11,
    { m: mat('pebbles'), y: 0.05, crown: 0, edge: 1 },
  );
  b.cast = cast;
  walked(w, [
    { from: [0, -84], to: [0, fog ? 74 : 40], wd: 6.4, crown: 0.07 },
    { from: [-3, -16], to: [-26, -15], wd: 11, y: 0.05, crown: 0 },
  ]);
  road(w, v);
  stones(w, v);
  fence(w, v);
  for (const [s, z] of [
    [-1, -18],
    [1, -22],
  ])
    X.guardrail(w, [
      [s * 3.75, -46],
      [s * 3.75, z],
    ]);
  const sg = (x: number, z: number, yaw: number, h: number, f: () => void) => {
    b.push().t(x, w.phys.height(x, z), z).ry(yaw);
    b.use(mat('wood'), '#7a6c5a');
    for (const s of [0.62, -0.62]) b.box(s, -0.3, -0.06, 0.1, h + 0.3, 0.1);
    f();
    b.solid(0, 0, 0, 1.4, 2, 0.2, { nocam: true });
    b.pop();
  };
  sg(5.5, -27, PI - 0.25, 2.5, () => roadSign(b, 0, 1.95, 0, 1.9, 1.05, ['Old County', 'Road 9']));
  w.obj.signP = V(5.0, w.phys.height(5, -5.4) + 1.35, -5.4);
  if (fog) lakeRoad(w);
  else {
    X.guardrail(w, [
      [-3.75, -12],
      [-3.75, 3],
    ]);
    X.barricade(b, -1.7, w.phys.height(-1.7, -8.5), -8.5, 0.12, 'Road closed');
    X.barricade(b, 2.3, w.phys.height(2.3, -8.1), -8.1, -0.2, '');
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
    // Captain Lund's side of it
    flag(w);
    hut(w, v);
    boats(w, v);
    gauge(w);
    slow(w);
    wrack(w);
    X.dock(w, -14, 0.5, 0, 14, 1.8, 0.5);
    X.bench(b, -8.2, w.phys.height(-8.2, -6.6), -6.6, 0.15);
    X.bin(b, -6.8, w.phys.height(-6.8, -7.6), -7.6);
    w.mark('dock', -14, 11, 0).mark('hut', -20.4, -12, -2).mark('flag', -11, -9.6, -1.2);
    if (v === 'gold' || v === 'dawn') rod(w);
    if (v === 'grey') search(w);
    // the board by the lot: on Tuesday there is a list on it, and from Wednesday on a face
    if (v !== 'gold')
      sg(-6.2, -14.8, 1.2, 1.9, () => {
        if (v === 'grey') sign(b, 'sheet', 0, 1.42, 0.04, 0.62, 0.78, '#7a6c5a');
        else poster(b, 0, 1.45, 0.03, 0.6, 0.8, missing());
      });
    // what the dam has to say about it, where you go down to the boats
    b.push().t(-6.9, w.phys.height(-6.9, -10.2), -10.2).ry(2.75);
    b.use(mat('wood'), '#7a6c5a');
    b.box(0, -0.3, -0.06, 0.1, 1.9, 0.09);
    sign(b, 'notice', 0, 1.36, 0.01, 0.5, 0.62, '#8a8a80');
    b.pop();
    w.obj.notice = V(-6.9, w.phys.height(-6.9, -10.2) + 1.36, -10.2);
  }
  /* poles and wires, back to where people live */
  const pl = [X.pole(w, 7.4, -74, 0.05), X.pole(w, 7.4, -46, -0.03), X.pole(w, 7.4, -20, 0.06)];
  X.wires(w, pl[0], pl[1], 0.8);
  X.wires(w, pl[1], pl[2], 0.9);
  if (!fog) far(w, v);
  woods(w, v);
  if (!fog) reeds(w);
  if (E.q.dens > 0.4) {
    const lf = motes(110, [24, 9, 24], {
      c: '#d98a3a',
      size: 0.09,
      vel: [0.7, -0.55, 0.25],
      swirl: 0.8,
      kind: 'leaf',
      op: night || fog ? 0.35 : 1,
    } as any) as any;
    w.scene.add(lf);
    w.ups.push(() => lf.follow?.(E.cam.position));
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
      w.ups.push(() => du.follow?.(E.cam.position));
    }
  }
  keeps(w, fog);
  pack(b);
  w.build();
  return w;
}
/** the other side: hills, the dam with its lamps, the lake in between */
function far(w: World, v: ShoreV) {
  const b = w.b,
    night = v === 'night',
    hc = { gold: '#7a6470', grey: '#8a9898', night: '#0c1620', dawn: '#a08c98' }[v as 'gold'],
    cast = b.cast;
  X.hills(w, 250, 26, hc, -1.5, 1.5, -2, 3);
  X.hills(w, 200, 13, new THREE.Color(hc).multiplyScalar(0.8).getStyle(), -1.35, 1.35, -2, 8);
  b.cast = false;
  b.use(mat('concrete'), night ? '#20282c' : '#a8a498');
  b.push().t(118, -2, 168).ry(-0.62);
  b.box(0, 0, 0, 74, 13, 5);
  for (let i = 0; i < 7; i++) b.box(-33 + i * 11, 0, -3, 1.6, 14.5, 2.4);
  b.pop();
  b.cast = cast;
  const lamps: number[][] = [];
  for (let i = 0; i < 6; i++) {
    const red = i === 5,
      h = halo(red ? '#ff5a3a' : '#ffd08a', night ? 5 : 2.6, night ? 0.9 : 0.35),
      x = 92 + i * 10,
      z = 186 - i * 7.2;
    h.position.set(x, 13.5, z);
    w.scene.add(h);
    lamps.push(red ? [x, 13.5, z, 0.9, 0.22, 0.12] : [x, 13.5, z, 1, 0.72, 0.38]);
  }
  const L = {
    gold: { deep: '#26404c', sky: '#e8a878', low: '#ffc07a', glit: '#ffd8a0', bed: '#8a6a48', chop: 0.85 },
    grey: { deep: '#435459', sky: '#b4bcbc', low: '#d4d0c4', glit: '#ffffff', bed: '#7a7664', chop: 1.25 },
    night: { deep: '#050c14', sky: '#101e2e', low: '#1e2e3a', glit: '#a8c8f0', bed: '#1c2626', chop: 0.8 },
    dawn: { deep: '#4c5a6a', sky: '#e8b8a8', low: '#ffd4ac', glit: '#ffe4c4', bed: '#8a7664', chop: 0.6 },
  }[v as 'gold'];
  water(w, { ...L, hill: hc, lamps: night ? lamps : [] });
  const mc = { gold: ['#ffd0a0', 0.05], grey: ['#d0d8d8', 0.13], night: ['#5a7890', 0.11], dawn: ['#ffe0d0', 0.2] }[v as 'gold'] as [string, number];
  w.scene.add(mist(16, [-46, 4, 46, 44], 0.8, 17, mc[0], mc[1], 6));
}
/** a gap for the lake, thick woods behind */
function woods(w: World, v: ShoreV) {
  const f = new Flora(w),
    r = rng(41),
    fog = v === 'fog',
    clear = (x: number, z: number) => Math.abs(x) < 6.4 || z > shoreZ(x) - 7.5 || (x < -6 && x > -27 && z > -23 && z < -4 && !fog);
  for (let i = 0; i < 116; i++) {
    const x = r.s() * r.r(6.8, 54),
      z = r.r(-82, 0);
    if (clear(x, z)) continue;
    // every tree is drawn from the same row of numbers as ever, so that none of them moves in front of a camera;
    // the ones that would stand on the bare ring are only left out
    const ring = z > shoreZ(x) - 11,
      k = r();
    if (k < 0.42) {
      const h = r.r(9, 17);
      if (!ring) f.pine(x, z, { h, seed: i });
    } else if (k < 0.74) {
      const h = r.r(7, 11),
        bare = v === 'grey' && r() < 0.3;
      if (!ring) f.birch(x, z, { h, seed: i, bare });
    } else {
      const h = r.r(7, 11);
      if (!ring) f.maple(x, z, { h, seed: i });
    }
  }
  f.maple(9.2, -14, { h: 9.5, seed: 3, pal: ['#d9651f', '#e8852a', '#c4481c'] });
  f.birch(-7.2, -22.5, { h: 10, seed: 8 });
  // grass begins where the lake has never been
  const low = (x: number, z: number) => w.phys.height(x, z) < (Math.abs(x) < 7 ? 1.02 : 1.72) + 0.3 * (fbm(x * 0.4, z * 0.4, 2) - 0.5);
  f.grass([-40, -74, 40, 2], 5200, (x, z) => Math.abs(x) < 4.1 || low(x, z) || (fog && z > -14) || (x < -4 && x > -26 && z > -21 && z < -10));
  f.grass([-8, -74, 8, -2], 1500, (x, z) => Math.abs(x) < 3.7 || Math.abs(x) > 5.2 || low(x, z) || (fog && z > -14), undefined, 0.5);
  f.litter([-20, -72, 20, -4], 1900, (x, z) => (fog ? z > 6 : false));
  f.done();
}
/** places where somebody would have put something down for a minute: `keep1` to `keep8`, on the surface itself. Four of them are there in the fog */
function keeps(w: World, fog: boolean) {
  const h = w.phys.height,
    L: [string, number, number, number][] = fog
      ? [
          ['against the post by the gate', 6.5, h(6.5, 3.0), 3.0],
          ['at the foot of the sign that counts', 4.4, h(4.4, 21.6), 21.6],
          ['on top of the mailbox', -4.75, h(-4.75, 31.6) + 1.25, 31.6],
          ['beside the dead lamp', -4.5, h(-4.5, 14.3), 14.3],
        ]
      : [
          ['at the end of the dock', -14.6, 0.5, 13.8],
          ['on the bench', -8.7, h(-8.2, -6.6) + 0.482, -6.68],
          ['in the blue boat', -19.7, h(-19.5, -7.2) + 0.375, -7.65],
          ['by the pole, on the tire', -11.6, h(-12, -9) + 0.28, -8.75],
          ['against the post by the gate', 6.5, h(6.5, 3.0), 3.0],
          ['at the foot of the sign', 4.55, h(4.55, -6.0) + 0.025, -6.0],
          ['on the counter of the bait hut', w.obj.counter.x, w.obj.counter.y, w.obj.counter.z],
          ['on the stump by the reeds', 12.7, h(12.6, -6.4) + 0.825, -6.4],
        ];
  L.forEach(([, x, y, z], i) => w.mark('keep' + (i + 1), x, z, 0, y));
  w.obj.keeps = L.map(([where, x, y, z], i) => ({ n: 'keep' + (i + 1), where, at: 'shore', p: V(x, y, z) }));
}
