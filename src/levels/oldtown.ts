import * as THREE from 'three';
import { World, Env, LightDef } from '../core/world';
import { mat, glow } from '../gfx/materials';
import { lake, waterCeiling } from '../gfx/sky';
import { motes, mist, Moths, halo, shafts } from '../gfx/fx';
import { Flora } from '../kit/flora';
import * as X from '../kit/ext';
import * as N from '../kit/int';
import { oldCar } from '../kit/cars';
import { paint, fit, F, board } from '../kit/signs';
import { chalk } from './station';
import { E } from '../core/engine';
import { Actor } from '../actors/actor';
import { folk } from '../actors/cast';
import { C, fbm, lerp, noise2, PI, rng, smooth, TAU, V } from '../core/util';
export type OldV = 'bell' | 'flood' | 'deep' | 'hour';
const deepEnv = (o: any = {}): Env => ({
  deep: true,
  bg: '#0b2a30',
  fog: { c: '#11383e', sun: '#1f5a5c', d: 0.03, k: 0.03, y: 0, max: 0.985 },
  sun: { c: '#8fe0d4', i: 1.25, dir: [0.18, 0.95, -0.24] },
  hemi: { s: '#5fa8a8', g: '#1c2c28', i: 1.0 },
  env: 0.35,
  caus: '#3f8a80',
  wind: 1.4,
  rim: '#2f7a78',
  amb: 'deep',
  surface: 'silt',
  post: { exposure: 1.18, bloom: 0.75, sat: 0.98, contrast: 1.05, shadow: '#5f8486', high: '#8e8468', vig: 0.6, ca: 0.0022 },
  ...o,
});
const ENV: Record<OldV, Env> = {
  bell: {
    sky: {
      top: '#2a3358',
      mid: '#7a4f6e',
      low: '#e07a58',
      sun: [-0.9, 0.02, 0.42],
      sunCol: '#ff9a68',
      sunSize: 0.6,
      cloud: 0.7,
      cloudCol: '#4a3558',
      cloudLit: '#e07a68',
      stars: 0.25,
    },
    fog: { c: '#5a4660', sun: '#c8745a', d: 0.0105, k: 0.05, y: 0, max: 0.93 },
    sun: { c: '#ff9468', i: 1.5, dir: [-0.86, 0.2, 0.42] },
    hemi: { s: '#7a78a8', g: '#4a3a3c', i: 1.15 },
    env: 0.6,
    wind: 0.8,
    wet: 0.2,
    rim: '#5a4468',
    amb: 'old',
    post: { exposure: 1.06, bloom: 0.6, sat: 0.92, contrast: 1.05, shadow: '#7a7490', high: '#94806c', vig: 0.55 },
  },
  flood: {
    sky: { top: '#101a34', mid: '#22324c', low: '#3a4a5c', cloud: 1, cloudCol: '#1a2438', cloudLit: '#4a5c74', moon: [0.42, 0.5, 0.4], moonI: 1.1 },
    fog: { c: '#22303f', sun: '#3a4c60', d: 0.015, k: 0.03, y: 0, max: 0.95 },
    sun: { c: '#9ab6e0', i: 2.5, dir: [0.4, 0.7, 0.3] },
    hemi: { s: '#6c84b0', g: '#3a3a40', i: 1.75 },
    env: 0.8,
    wind: 1.8,
    wet: 0.85,
    rim: '#5a74a0',
    amb: 'old',
    post: { exposure: 1.5, bloom: 0.65, sat: 0.9, contrast: 1.04, shadow: '#6c7c98', high: '#90846e', vig: 0.5 },
  },
  deep: deepEnv(),
  hour: deepEnv({
    bg: '#12384a',
    fog: { c: '#2a5e70', sun: '#6aa4ac', d: 0.0165, k: 0.03, y: 0, max: 0.975 },
    sun: { c: '#d8f4f4', i: 2.7, dir: [0.18, 0.95, -0.24] },
    hemi: { s: '#9cc8dc', g: '#4a4c48', i: 1.65 },
    env: 0.5,
    caus: '#5aa4a8',
    rim: '#6ab0c0',
    post: { exposure: 1.2, bloom: 0.8, sat: 1.08, contrast: 1.04, shadow: '#6a8494', high: '#a08a68', vig: 0.48, ca: 0.0018 },
  }),
};
/** Old Marrow. The road comes down from the north (-z). The church is at the bottom of the street (+z). */
export function oldtown(v: OldV): World {
  const w = new World(26),
    b = w.b,
    r = rng(1951),
    deep = v === 'deep' || v === 'hour',
    y0 = 0.35,
    H = 2.7;
  w.name = 'oldtown';
  w.env = ENV[v];
  const wp = (c: string) => (deep ? new THREE.Color(c).multiplyScalar(0.72).lerp(new THREE.Color('#5a7a70'), 0.35).getStyle() : c);
  w.phys.height = (x, z) => {
    let h = smooth(-34, -84, z) * 9;
    const a = Math.abs(x);
    h += smooth(24, 46, a) * 9 + smooth(50, 70, z) * 8;
    h += (fbm(x * 0.06, z * 0.06, 4) - 0.5) * 1.6 * smooth(20, 32, a);
    if (deep) h += (fbm(x * 0.35, z * 0.35, 3) - 0.5) * 0.22 * smooth(3.4, 5, a);
    return h;
  };
  w.phys.bounds = [-27, -80, 27, 50];
  w.surf = (x, z) => {
    const inn =
      (x < -8.4 && x > -17.6 && z > -30.6 && z < -21.4) || (x > 8.4 && x < 18.6 && z > -6.1 && z < 2.1) || (Math.abs(x) < 5 && z > 29 && z < 48);
    return inn ? 'wood' : deep ? 'silt' : Math.abs(x) < 3.4 ? 'road' : v === 'flood' ? 'water' : 'grass';
  };
  const col = C('#fff'),
    silt = mat('silt'),
    g1 = mat('grass'),
    g2 = mat('leaves'),
    dirt = mat('dirt');
  X.terrain(
    w,
    [-48, -92, 48, 70],
    2,
    (x, z) => (deep ? silt : Math.abs(x) < 5.4 && z < 24 ? dirt : fbm(x * 0.1, z * 0.1, 3) > 0.52 ? g2 : g1),
    (x, z) => col.setRGB(1, 1, 1).multiplyScalar(0.82 + 0.4 * noise2(x * 0.26, z * 0.26)),
    -0.02,
  );
  const A = mat('asphalt', { bump: 0.45 });
  const rd = [
    [0, -92],
    [0, 21],
  ];
  X.strip(w, rd, 6.6, { m: A, y: 0.03, col: deep ? '#a8c0b8' : '#ffffff' });
  X.dashes(
    w,
    [
      [0, -90],
      [0, 18],
    ],
    { col: deep ? '#8a9a70' : '#d8d0b0', len: 2, gap: 4 },
  );
  const loop: number[][] = [];
  for (let i = 0; i <= 20; i++) {
    const a = -PI / 2 + (i / 20) * TAU;
    loop.push([Math.cos(a) * 6.2, 26.4 + Math.sin(a) * 5.4 - 0.2]);
  }
  void loop;
  X.strip(
    w,
    [
      [-9, 23],
      [9, 23],
    ],
    6,
    { m: A, y: 0.034, crown: 0, col: deep ? '#a8c0b8' : '#ffffff' },
  );
  const con = mat('concrete'),
    cc = deep ? '#a8b8a8' : '#d8d2c4';
  for (const s of [1, -1])
    for (let z = -40; z < 20; z += 10) {
      b.use(con, cc);
      b.box(s * 4.6, -0.2, z + 5, 1.9, 0.3, 9.96);
      w.phys.box(s * 4.6, z + 5, 1.9, 10, -1, 0.1, 0, { nocam: true });
    }
  // the sign that keeps count
  {
    const x = 5.6,
      z = -47,
      y = w.phys.height(x, z);
    b.push()
      .t(x, y, z)
      .ry(PI - 0.25);
    b.use(mat('wood'), '#7a6e5c');
    for (const s of [0.95, -0.95]) b.box(s, -0.3, -0.07, 0.14, 2.9, 0.14);
    const q = (w.obj.sign = new THREE.Group());
    q.position.copy(b.world(0, 2.0, 0.02));
    q.rotation.y = PI - 0.25;
    b.pop();
    w.obj.pop = (n: number | string) => {
      q.clear();
      const bb = new (b.constructor as any)();
      board(bb, 0, 0, 0, 2.5, 1.2, 'Old Marrow', { sub: 'pop. ' + n, bg: '#e8dcbc', fg: '#2a3a34', frame: '#5a4c3a', age: deep ? 3 : 1 });
      bb.build(q);
      q.traverse((m: any) => (m.castShadow = true));
    };
    w.obj.pop(deep ? 36 : 214);
    w.scene.add(q);
    w.obj.signP = q.position.clone();
    w.phys.box(x, z, 2.2, 0.2, y - 1, y + 2.6, PI - 0.25, { nocam: true });
    w.mark('sign', 3.8, -48.6, 0.6);
  }
  lindqvist(w, v, y0, H, wp);
  school(w, v, y0, wp);
  church(w, v, y0, wp);
  // the rest of the street
  const hs: [number, number, number, any][] = [
    [14, -29, -PI / 2, { col: '#b8b49e', fl: 2, porch: 'full', axis: 'z' }],
    [-13.4, -10.5, PI / 2, { col: '#a8a890', fl: 1, porch: 'half' }],
    [14.2, 12.5, -PI / 2, { col: '#c0b098', fl: 2, porch: 'half' }],
    [-14, 26, PI / 2 + 0.25, { col: '#b0b4a4', fl: 2, porch: 'full' }],
    [15.5, 28.5, -PI / 2 - 0.3, { col: '#b8a890', fl: 1, porch: 'stoop' }],
  ];
  w.obj.homes = hs.map(([x, z, a, o], i) =>
    X.house(w, x, z, a, {
      seed: 60 + i,
      ruin: deep,
      lit: 0,
      porchOn: false,
      pumpkin: false,
      w: 8.4,
      d: 7.4,
      porchTag: 'old' + i,
      roof: deep ? '#4a5a54' : undefined,
      trim: deep ? '#a8b4a4' : '#e0d8c4',
      ...o,
      col: deep ? wp(o.col) : o.col,
    }),
  );
  X.shop(w, -9.4, 5.4, PI / 2, {
    name: 'Halvorsen’s',
    sub: 'dry goods and post office',
    w: 10,
    bg: deep ? '#2c4a44' : '#2f5a4a',
    fg: '#e8dcc0',
    lit: false,
    brick: deep ? '#8aa090' : '#d8b098',
    fl: 2,
    aw: null,
    seed: 4,
  });
  X.shop(w, -9.4, 16, PI / 2, {
    name: 'Marrow Creamery',
    w: 8,
    bg: deep ? '#4a5a50' : '#a88a4a',
    fg: '#e8dcc0',
    lit: false,
    brick: deep ? '#90a898' : '#e0c8a8',
    fl: 1,
    aw: null,
    seed: 5,
  });
  // lamps along the street: long dead
  const lamps: LightDef[] = [];
  w.obj.lamps = lamps;
  for (const [x, z, a] of [
    [-4.3, -38, PI / 2],
    [4.3, -17, -PI / 2],
    [-4.3, -1, PI / 2],
    [4.3, 8.5, -PI / 2],
    [-4.6, 21.5, PI / 2],
  ])
    lamps.push(X.streetLamp(w, x, z, a, { on: false, dead: v !== 'hour', tag: 'old', y: 0.1, moths: false }));
  w.mark('fakelamp', 4.4, -9.5, -PI / 2, 0.1);
  // the green: a stone trough, benches, a big maple
  b.use(mat('stone'), deep ? '#90a49a' : '#c8c0b0');
  b.cyl(2.6, 0, 24.6, 0.85, 0.8, 0.18, 18, { solid: true });
  b.use(mat('metal'), deep ? '#6a8a7a' : '#3c5a4a');
  b.cyl(2.6, 0.18, 24.6, 0.12, 0.09, 0.85, 12);
  b.cyl(2.6, 1.03, 24.6, 0.11, 0.06, 0.16, 12);
  b.tube(
    [
      [2.6, 0.82, 24.6],
      [2.6, 0.9, 24.3],
      [2.6, 0.78, 24.14],
      [2.6, 0.68, 24.12],
    ],
    0.035,
    8,
  );
  b.tube(
    [
      [2.6, 1.12, 24.6],
      [2.6, 1.2, 24.86],
      [2.6, 0.7, 25.14],
    ],
    0.022,
    7,
  );
  b.use(mat('plank'), deep ? '#7a9088' : '#9a8468');
  b.box(2.6, 0.1, 23.6, 0.7, 0.4, 0.45);
  X.bench(b, -3.6, 0, 26.0, PI / 2);
  X.bench(b, 4.4, 0, 27.4, -PI / 2);
  const f = new Flora(w);
  (f as any).deep = deep;
  const bare = deep || v === 'flood';
  f.maple(-7.5, 28.5, { h: 9, seed: 5, bare });
  f.maple(7.8, 21, { h: 8, seed: 9, bare });
  for (const [x, z] of [
    [-7.4, -18.5],
    [7.4, -22],
    [7.6, 6.4],
    [-20.5, -3],
    [21, -14],
    [-20, 14],
    [22, 18],
    [-22, -34],
    [22, -38],
    [-9.6, -36],
    [9.8, -40],
  ])
    f.maple(x, z, { h: r.r(6, 9), seed: x * 3 + z, bare });
  for (let i = 0; i < 46; i++) {
    const a = r() * TAU,
      R = r.r(27, 44),
      x = Math.cos(a) * R * 0.9,
      z = -14 + Math.sin(a) * R * 1.55;
    if (Math.abs(x) < 7) continue;
    r() < 0.6 ? f.pine(x, z, { h: r.r(7, 13), seed: i, bare: deep }) : f.maple(x, z, { h: r.r(6, 9), seed: i, bare });
  }
  if (!deep) {
    f.grass(
      [-26, -70, 26, 48],
      2600,
      (x, z) => Math.abs(x) < 5.8 || (x < -8 && x > -18 && z > -31 && z < -21) || (x > 8 && x < 19 && z > -7 && z < 3) || (Math.abs(x) < 6 && z > 28),
    );
    f.litter([-24, -50, 24, 48], 1300, () => false);
  } else
    f.grass(
      [-26, -70, 26, 48],
      1500,
      (x, z) => Math.abs(x) < 4 || (x < -6 && x > -18 && z > -31 && z < -21) || (x > 7 && x < 19 && z > -7 && z < 3) || (Math.abs(x) < 6 && z > 28),
      ['#3f5a4a', '#4a6a54', '#5a7a5c'],
      1.5,
      'weed',
    );
  X.picket(
    w,
    [
      [-8, -20.4],
      [-20, -20.4],
    ],
    { h: 0.9, col: deep ? '#90a898' : '#ddd6c4' },
  );
  X.picket(
    w,
    [
      [8.4, -7.4],
      [20, -7.4],
    ],
    { h: 0.9, col: deep ? '#90a898' : '#ddd6c4' },
  );
  X.boards(
    w,
    [
      [8, 4],
      [18, 4],
    ],
    1.7,
    deep ? '#6a8078' : '#8a7c68',
  );
  f.done();
  // what people left on the kerb
  const junk = (x: number, z: number, a: number, k: number) => {
    b.push().t(x, w.phys.height(x, z), z).ry(a);
    if (k === 0) {
      b.use(mat('wood'), wp('#8a5a34'));
      b.box(0, 0, 0, 1, 0.9, 0.45, { solid: { nocam: true } });
      b.box(0, 0.9, 0.05, 0.9, 0.05, 0.5);
    } else if (k === 1) {
      b.use(mat('metal'), wp('#7a7468'));
      b.box(0, 0.25, 0, 1.4, 0.05, 1.9);
      b.bar(-0.7, 0, -0.95, -0.7, 0.95, -0.95, 0.02);
      b.bar(0.7, 0, -0.95, 0.7, 0.95, -0.95, 0.02);
      b.bar(-0.7, 0.95, -0.95, 0.7, 0.95, -0.95, 0.02);
      b.solid(0, 0, 0, 1.4, 0.5, 1.9, { nocam: true });
    } else {
      N.crate(b, 0, 0, 0, 0.2, 0.55, 0.42);
      N.crate(b, 0.15, 0.42, 0.05, 0.6, 0.42, 0.3);
      b.solid(0, 0, 0, 0.6, 0.7, 0.5, { nocam: true });
    }
    b.pop();
  };
  junk(5.0, -24, 0.4, 0);
  junk(-5.0, -15, -0.3, 2);
  junk(5.1, 3.4, 1.2, 2);
  junk(-5.1, 11, 0.2, 1);
  junk(4.9, 16, -0.4, 0);
  w.hide(5.7, -24.4, PI / 2, true);
  w.hide(-5.8, -14.6, -PI / 2, true);
  w.hide(5.8, 3.0, PI / 2, true);
  w.hide(-5.9, 11.6, -PI / 2, true);
  w.hide(5.8, 16.4, PI / 2, true);
  if (deep) {
    b.push()
      .t(-3.7, w.phys.height(-3.7, -29) - 0.08, -29)
      .ry(0.12);
    oldCar(b, '#5f8a8c', { silt: '#a9b5a4' });
    b.solid(0, 0.3, 0, 1.7, 0.6, 4.3);
    b.pop();
    w.hide(-5.2, -29, -PI / 2, true);
  }
  // water, light and what drifts in it
  if (deep) {
    const cl = waterCeiling(26, 260, v === 'hour' ? '#9ff0e0' : '#5fb8b0', [14, -34]) as any;
    w.scene.add(cl);
    w.scene.add(shafts(v === 'hour' ? 20 : 13, [-24, -60, 24, 46], 0, 26, '#9fe8d8', v === 'hour' ? 0.075 : 0.05, 5));
    for (const [n, s, k, op] of [
      [260, 0.03, 'silt', 0.5],
      [150, 0.012, 'dot', 0.6],
    ] as any) {
      const m = motes(Math.round(n * Math.max(0.4, E.q.dens)), [16, 7, 16], {
        c: '#b8d8c8',
        size: s,
        vel: [0.05, 0.035, 0.03],
        swirl: 0.5,
        kind: k,
        op,
      } as any) as any;
      w.scene.add(m);
      w.ups.push(() => m.follow?.(E.cam));
    }
    w.scene.add(mist(20, [-24, -58, 24, 46], 0.7, 13, '#3f7a74', 0.12, 3));
    {
      const rr = rng(4);
      for (let i = 0; i < 46; i++) {
        const x = rr.s() * rr.r(5.6, 22),
          z = rr.r(-56, 24);
        b.use(silt, '#ffffff');
        b.sphere(x, w.phys.height(x, z) - 0.12, z, rr.r(0.5, 1.6), rr.r(0.16, 0.34), rr.r(0.5, 1.6), 12, 7);
      }
    }
  } else {
    X.hills(w, 130, 26, v === 'bell' ? '#4a3c58' : '#0e1622', 0, TAU, 4, 4);
    const lk = lake(
      120,
      190,
      v === 'bell'
        ? { deep: '#2a2c44', sky: '#9a5a68', low: '#e08a64', glit: '#ffb08a', chop: 0.35 }
        : { deep: '#0a1018', sky: '#1c2838', low: '#26323f', glit: '#a8b8d0', chop: 0.6 },
    ) as any;
    lk.position.set(0, -1.2, -10);
    w.scene.add(lk);
    w.obj.flood = lk;
    if (v === 'flood') {
      const rn = motes(700, [13, 9, 13], { c: '#a8bcd8', size: 0.03, vel: [0.6, -9, 0.3], swirl: 0, kind: 'rain', op: 0.5 } as any) as any;
      w.scene.add(rn);
      w.ups.push(() => rn.follow?.(E.cam));
    } else {
      const lf = motes(60, [22, 8, 22], { c: '#c87a3a', size: 0.09, vel: [0.6, -0.5, 0.2], swirl: 0.8, kind: 'leaf', op: 0.9 } as any) as any;
      w.scene.add(lf);
      w.ups.push(() => lf.follow?.(E.cam));
    }
    w.scene.add(mist(12, [-20, -50, 20, 40], 0.5, 12, v === 'bell' ? '#c08a84' : '#4a5a70', 0.1, 6));
  }
  w.mark('north', 0.8, -72, 0)
    .mark('hill', 0.5, -58, 0)
    .mark('street', 0, -36, 0)
    .mark('mid', 0, -10, 0)
    .mark('south', 0, 14, 0)
    .mark('green', 0, 22.2, 0)
    .mark('lindgate', -4.8, -26, -PI / 2, 0.1)
    .mark('schoolgate', 5.2, -2, PI / 2, 0.1)
    .mark('yardL', -19.5, -26, PI / 2)
    .mark('sideL', -13, -19, PI / 2)
    .mark('sideR', 13, 3.4, PI)
    .mark('behindS', 20.6, -2, PI);
  void halo;
  void Moths;
  void glow;
  void lerp;
  w.build();
  return w;
}
/** dressed people who stopped. baked to plain geometry so a street of them is cheap */
export function still(w: World, x: number, z: number, yaw: number, seed: number, era: number, look?: any, pose?: (a: Actor) => void): THREE.Group {
  const a = new Actor((pose ? 'folk' : 'still') + seed, look || folk(seed, era, 0.42));
  a.an.mode = 'still';
  a.expr('still');
  pose?.(a);
  a.root.position.set(0, 0, 0);
  a.root.rotation.set(0, 0, 0);
  for (let i = 0; i < 3; i++) a.an.update(0.4, a.root);
  a.root.updateMatrixWorld(true);
  const g = new THREE.Group(),
    hd = new THREE.Group();
  g.add(hd);
  const p = new THREE.Vector3(),
    n = new THREE.Vector3(),
    nm = new THREE.Matrix3(),
    bm = new THREE.Matrix4();
  a.root.traverse((o: any) => {
    if (!o.isMesh && !o.isSkinnedMesh) return;
    const src = o.geometry as THREE.BufferGeometry,
      geo = src.clone();
    const P = geo.attributes.position as THREE.BufferAttribute,
      Nn = geo.attributes.normal as THREE.BufferAttribute;
    if (o.isSkinnedMesh) {
      const si = geo.attributes.skinIndex,
        sw = geo.attributes.skinWeight;
      const m = new THREE.Matrix4(),
        t = new THREE.Matrix4();
      const mats = o.skeleton.bones.map((bn: any, i: number) => new THREE.Matrix4().multiplyMatrices(bn.matrixWorld, o.skeleton.boneInverses[i]));
      for (let i = 0; i < P.count; i++) {
        m.elements.fill(0);
        for (let k = 0; k < 4; k++) {
          const wt = (sw as any).getComponent(i, k);
          if (!wt) continue;
          t.copy(mats[(si as any).getComponent(i, k)]);
          for (let e = 0; e < 16; e++) m.elements[e] += t.elements[e] * wt;
        }
        bm.multiplyMatrices(m, o.bindMatrix);
        p.fromBufferAttribute(P, i).applyMatrix4(bm);
        P.setXYZ(i, p.x, p.y, p.z);
        nm.setFromMatrix4(bm);
        n.fromBufferAttribute(Nn, i).applyMatrix3(nm).normalize();
        Nn.setXYZ(i, n.x, n.y, n.z);
      }
      geo.deleteAttribute('skinIndex');
      geo.deleteAttribute('skinWeight');
    } else {
      geo.applyMatrix4(o.matrixWorld);
    }
    const q = new THREE.Mesh(geo, o.material);
    q.castShadow = true;
    q.receiveShadow = true;
    q.frustumCulled = true;
    geo.computeBoundingSphere();
    g.add(q);
  });
  g.position.set(x, w.phys.ground(x, z, 4), z);
  g.rotation.y = yaw;
  w.scene.add(g);
  (w.obj.stills ||= []).push(g);
  g.userData.yaw = yaw;
  g.userData.head = 1.5;
  g.userData.col = w.phys.cyl(x, z, 0.26, g.position.y, g.position.y + 1.7, { nocam: true } as any);
  return g;
}
function lindqvist(w: World, v: OldV, y: number, H: number, wp: (c: string) => string) {
  const b = w.b,
    deep = v === 'deep' || v === 'hour',
    fl = mat('floral'),
    st = mat('stripes'),
    sid = mat('siding'),
    pk = mat('plank'),
    sc = wp('#c4bda4'),
    tr = deep ? '#94a898' : '#e4dac2',
    dk = deep ? '#000' : undefined;
  void dk;
  const win = (u: number, ww = 1.15): N.Op => ({ u, w: ww, k: 'win', y0: 0.86, y1: 2.12 });
  const o = (a: THREE.Material, ac: string, ops: N.Op[] = []) => ({ y, in_: a, ic: wp(ac), out: sid, oc: sc, trim: tr, ops });
  b.use(mat('stone'), deep ? '#8a9e94' : '#a8a498');
  b.box(-13, -1, -26, 9.1, y + 0.99, 9.1);
  b.use(pk, wp('#a8845c'));
  b.box(-13, y - 0.02, -26, 8.9, 0.02, 8.9);
  w.phys.box(-13, -26, 9, 9, -1, y);
  N.wall(w, -8.5, -30.5, -8.5, -21.5, H, o(fl, '#e0d4b4', [win(1.8), { u: 4.5, w: 0.96, k: 'door' }, win(7.2)]));
  N.wall(w, -17.5, -21.5, -17.5, -30.5, H, o(fl, '#e0d4b4', [win(2.2), { u: 4.5, w: 0.9, k: 'door' }]));
  N.wall(w, -17.5, -30.5, -8.5, -30.5, H, o(fl, '#e0d4b4', [win(3), win(6.6)]));
  N.wall(w, -8.5, -21.5, -17.5, -21.5, H, o(st, '#d8c89c', [win(2.6), win(6.2)]));
  N.wall(w, -17.5, -27, -8.5, -27, H, {
    y,
    in_: st,
    ic: wp('#d0c090'),
    out: fl,
    oc: wp('#e0d4b4'),
    trim: tr,
    ops: [{ u: 5.8, w: 1.5, k: 'arch', y1: 2.15 }],
  });
  N.wall(w, -8.5, -25, -17.5, -25, H, {
    y,
    in_: st,
    ic: wp('#d0c090'),
    out: st,
    oc: wp('#d8c89c'),
    trim: tr,
    ops: [{ u: 4.2, w: 1.3, k: 'arch', y1: 2.15 }],
  });
  b.use(mat('damp', { bump: 0.3 }), wp('#d8d0bc'));
  b.box(-13, y + H, -26, 9, 0.12, 9);
  w.phys.box(-13, -26, 9, 9, y + H, y + H + 0.3);
  b.use(sid, sc);
  b.box(-13, y + H + 0.1, -26, 9.12, 2.7, 9.12);
  b.use(mat(null, { rough: 0.62, key: 'wpaint' }), tr);
  b.box(-13, y + H + 0.02, -26, 9.2, 0.14, 9.2);
  for (const s of [-1, 1]) {
    b.push()
      .t(-8.42, y + H + 0.75, -26 + s * 2.4)
      .ry(PI / 2);
    X.window_(b, w, 0, 0, 0.0, 1.0, 1.4, { trim: tr, dark: deep ? '#050a0a' : undefined });
    b.pop();
  }
  b.use(mat('shingle'), deep ? '#4a5c56' : '#4c443e');
  b.push()
    .t(-13, y + H + 2.8, -26)
    .ry(PI / 2);
  b.prism(
    [
      [-5, 0],
      [5, 0],
      [0, 3.2],
    ],
    -5,
    5,
  );
  b.pop();
  b.use(mat('brick'), deep ? '#7a9088' : '#e0c0a8');
  b.box(-15.2, y + H + 3, -28.4, 0.8, 3.4, 0.7);
  // porch
  b.use(pk, wp('#8f8676'));
  b.box(-7.4, y - 0.1, -26, 2.1, 0.09, 9);
  w.phys.box(-7.4, -26, 2.1, 9, -1, y - 0.01);
  w.phys.ramp(-5.85, -26, 1.6, 1.0, 0, y - 0.01, PI / 2);
  b.use(pk, wp('#8a8070'));
  for (let i = 0; i < 2; i++) b.box(-6.2 + i * 0.32, y - 0.2 - i * 0.13, -26, 0.34, 0.05, 1.7);
  b.use(mat(null, { rough: 0.62, key: 'wpaint' }), tr);
  for (const z of [-30.3, -28, -25, -21.7]) b.box(-6.45, y, z === -25 ? -24.6 : z === -28 ? -27.4 : z, 0.13, 2.45, 0.13);
  for (const [a, c] of [
    [-30.3, -27.4],
    [-24.6, -21.7],
  ]) {
    b.box(-6.45, y + 0.8, (a + c) / 2, 0.08, 0.06, c - a);
    for (let z = a + 0.2; z < c; z += 0.18) b.box(-6.45, y + 0.06, z, 0.035, 0.75, 0.035);
    w.phys.box(-6.45, (a + c) / 2, 0.12, c - a, -1, y + 0.9, 0, { nocam: true });
  }
  b.box(-7.4, y + 2.45, -26, 2.3, 0.15, 9.2);
  b.use(mat('shingle'), deep ? '#4a5c56' : '#4c443e');
  b.push()
    .t(-7.35, y + 2.82, -26)
    .ry(PI / 2)
    .rx(0.2);
  b.box(0, -0.05, 0, 9.5, 0.09, 2.6);
  b.pop();
  w.obj.lindD = new N.Door(w, -8.5, y, -26, PI / 2, { w: 0.94, col: deep ? '#4a4438' : '#5a3a2c', dir: 1 });
  w.obj.lindD.g.rotation.y = -PI / 2;
  if (v === 'deep') w.obj.lindD.snap(0.5);
  {
    const lx = -8.28,
      ly = y + 1.95,
      lz = -25.2;
    b.use(mat(null, { rough: 0.35, side: THREE.DoubleSide, key: 'enamel' }), '#2f4a48');
    b.lathe(
      lx + 0.06,
      ly + 0.08,
      lz,
      [
        [0.12, -0.01],
        [0.105, 0.03],
        [0.04, 0.1],
        [0.02, 0.13],
      ],
      16,
    );
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 9), glow('#ffc070', 9));
    bulb.position.set(lx + 0.06, ly + 0.03, lz);
    w.scene.add(bulb);
    const h = halo('#ffb260', 1.8, 0.8);
    h.position.copy(bulb.position);
    w.scene.add(h);
    const l = w.light(lx + 0.4, ly - 0.05, lz, '#ffb060', 26, 12, { mesh: bulb, halo: h, tag: 'lind', pri: 2 });
    l.on = false;
    w.obj.lind = l;
    w.obj.lindP = bulb.position.clone();
  }
  // hall: the crank telephone. parlour and kitchen as they were left
  {
    b.push().t(-13.6, y + 1.2, -26.9);
    b.use(mat('wood', { rough: 0.5 }), wp('#8a5a30'));
    b.box(0, 0, 0.07, 0.24, 0.52, 0.14, { r: 0.012 });
    b.prism(
      [
        [-0.13, 0],
        [0.13, 0],
        [0.13, 0.03],
        [-0.13, 0.03],
      ],
      0.02,
      0.24,
    );
    b.use(mat(null, { rough: 0.3, metal: 0.9 }), deep ? '#7a9080' : '#c8a85a');
    for (const s of [1, -1]) b.sphere(s * 0.055, 0.47, 0.155, 0.036, 0.036, 0.022, 12, 8);
    b.use(mat(null, { rough: 0.5, key: 'iblack' }), '#1a1a18');
    b.push()
      .t(0, 0.27, 0.14)
      .rx(PI / 2 + 0.2);
    b.cyl(0, 0, 0, 0.018, 0.018, 0.1, 10);
    b.cyl(0, 0.1, 0, 0.022, 0.045, 0.05, 16);
    b.pop();
    b.cyl(-0.16, 0.2, 0.08, 0.034, 0.02, 0.14, 12);
    b.use(mat(null, { rough: 0.3, metal: 0.9 }), '#a8a49a');
    b.bar(0.12, 0.2, 0.08, 0.19, 0.2, 0.08, 0.008, 6);
    b.pop();
    w.obj.phone = V(-13.6, y + 1.42, -26.7);
    const c = new THREE.Group();
    c.position.set(-13.41, y + 1.4, -26.82);
    const cb = new (b.constructor as any)();
    cb.use(mat(null, { rough: 0.3, metal: 0.9 }), '#a8a49a');
    cb.bar(0, 0, 0, 0, 0.09, 0, 0.008, 6);
    cb.use(mat('wood'), '#5a3a20');
    cb.bar(0, 0.09, 0, 0.05, 0.09, 0, 0.014, 8);
    cb.build(c);
    w.scene.add(c);
    w.obj.crank = c;
  }
  N.couch(w, [-15.2, y, -29.9, 0], 1.9, wp('#7a4a3a'));
  N.couch(w, [-10.2, y, -28.4, -PI / 2 - 0.3], 0.95, wp('#5a6a5a'));
  N.table(w, [-12.4, y, -28.9, 0], 1, 0.6, 0.5, wp('#8a5a34'));
  N.shelf(w, [-17.25, y, -28.8, PI / 2], 1.4, 1.9, { n: 5, seed: 3, col: wp('#7a5030') });
  N.table(w, [-12.6, y, -23.2, 0], 1.5, 0.9, 0.75, wp('#a8784a'));
  for (const [dx, dz, a] of [
    [-0.4, 0.7, PI],
    [0.4, -0.7, 0],
    [-0.4, -0.7, 0],
  ])
    N.chair(w, [-12.6 + dx, y, -23.2 + dz, a], wp('#a8784a'));
  N.cabinet(w, [-15.6, y, -21.9, PI], 2.6, { sink: 0, col: wp('#c8c4a8'), top: wp('#b8a888') });
  N.stove(w, [-17.05, y, -23.6, PI / 2]);
  for (const z of [-0.2, 0.2]) N.plate(b, -12.6 + z * 1.4, y + 0.757, -23.2 + z, wp('#efe8d6'));
  N.dresser(w, [-16.4, y, -25.35, PI], 0.9, 2, wp('#7a5030'), 0.8);
  N.picture(w, [-11.0, y + 1.6, -26.9, 0], 0.4, 0.5, 'lindq', (g, a, h) => {
    g.fillStyle = '#a89a78';
    g.fillRect(0, 0, a, h);
    g.fillStyle = '#4a3a28';
    for (const x of [0.33, 0.66]) {
      g.beginPath();
      g.ellipse(a * x, h * 0.42, a * 0.12, h * 0.12, 0, 0, 7);
      g.fill();
      g.fillRect(a * (x - 0.15), h * 0.55, a * 0.3, h * 0.45);
    }
  });
  if (v === 'deep') {
    w.light(-12.6, y + 1.7, -23, '#5fb8a8', 7, 7);
    w.light(-13.6, y + 1.8, -28.8, '#5fb8a8', 7, 7);
    w.light(-12, y + 1.9, -26, '#7ac8b8', 5, 5);
  }
  w.hide(-16.6, -30.0, 0, true);
  w.hide(-15.9, -22.8, PI / 2, true);
  w.mark('lindporch', -7.3, -26, -PI / 2, y)
    .mark('lindhall', -10.0, -26, -PI / 2, y)
    .mark('phone', -13.5, -26.1, PI, y)
    .mark('parlour', -12.4, -27.9, PI, y)
    .mark('lindkit', -13.4, -24.2, 0, y)
    .mark('lindback', -16.7, -26, -PI / 2, y)
    .mark('lindout', -18.8, -26, -PI / 2);
  w.phys.ramp(-18.0, -26, 1.2, 0.9, 0, y, PI / 2);
}
function school(w: World, v: OldV, y: number, wp: (c: string) => string) {
  const b = w.b,
    deep = v === 'deep' || v === 'hour',
    H = 3.4,
    sid = mat('siding'),
    pl = mat('damp', { bump: 0.35 }),
    sc = wp('#a8482f'),
    tr = deep ? '#94a898' : '#ece4d0';
  const win = (u: number, ww = 1.1): N.Op => ({ u, w: ww, k: 'win', y0: 1.05, y1: 2.75 });
  const o = (ops: N.Op[] = []) => ({ y, in_: pl, ic: wp('#d8d4bc'), out: sid, oc: sc, trim: tr, ops, rail: true });
  b.use(mat('stone'), deep ? '#8a9e94' : '#a8a498');
  b.box(13.5, -1, -2, 10.1, y + 0.99, 8.1);
  b.use(mat('plank'), wp('#a8845c'));
  b.box(13.5, y - 0.02, -2, 9.9, 0.02, 7.9);
  w.phys.box(13.5, -2, 10, 8, -1, y);
  N.wall(w, 8.5, 2, 8.5, -6, H, o([win(1.6), { u: 4, w: 1.2, k: 'door', y1: 2.2 }, win(6.4)]));
  N.wall(w, 18.5, -6, 18.5, 2, H, o());
  N.wall(w, 8.5, -6, 18.5, -6, H, o([win(2), win(4.6), win(7.2)]));
  N.wall(w, 18.5, 2, 8.5, 2, H, o([{ u: 1.2, w: 0.92, k: 'door' }, win(4.2), win(7.2)]));
  b.use(mat('damp', { bump: 0.3 }), wp('#d8d0bc'));
  b.box(13.5, y + H, -2, 10, 0.1, 8);
  w.phys.box(13.5, -2, 10, 8, y + H, y + H + 0.3);
  b.use(sid, sc);
  b.push()
    .t(13.5, y + H + 0.1, -2)
    .ry(PI / 2);
  b.prism(
    [
      [-4.06, 0],
      [4.06, 0],
      [0, 2.7],
    ],
    -5.06,
    5.06,
  );
  b.use(mat('shingle'), deep ? '#4a5c56' : '#4c443e');
  for (const s of [1, -1]) {
    b.push()
      .t(s * 2.2, 1.4, 0)
      .rz(-s * Math.atan(2.7 / 4.06));
    b.box(0, 0, 0, 5.4, 0.1, 10.9);
    b.pop();
  }
  b.pop();
  {
    b.use(mat(null, { rough: 0.6, key: 'wpaint' }), tr);
    b.box(9.6, y + H + 2.3, -2, 1.1, 1.3, 1.1);
    b.use(mat('shingle'), deep ? '#4a5c56' : '#4c443e');
    b.push()
      .t(9.6, y + H + 3.6, -2)
      .ry(PI / 4);
    b.cyl(0, 0, 0, 0.95, 0.02, 1.0, 4);
    b.pop();
  }
  b.push()
    .t(8.36, y + 2.75, -2)
    .ry(-PI / 2);
  board(b, 0, 0, 0.02, 2.2, 0.4, 'Marrow School', { bg: deep ? '#8a9e90' : '#efe6d0', fg: '#2a2a20', font: F.cap, frame: null, age: deep ? 3 : 1 });
  b.pop();
  b.use(mat('stone'), deep ? '#8a9e94' : '#b8b4a8');
  b.box(7.9, -0.2, -2, 1.2, y + 0.18, 2);
  w.phys.box(8.0, -2, 1.1, 2, -1, y);
  w.phys.ramp(7.0, -2, 2, 0.9, 0, y, PI / 2);
  w.phys.ramp(17.3, 2.6, 1.2, 1.0, 0, y, PI);
  w.obj.schoolD = new N.Door(w, 8.5, y, -2, -PI / 2, { w: 1.16, h: 2.16, col: deep ? '#4a4438' : '#6a4a30', dir: -1 });
  if (deep) w.obj.schoolD.snap(1.4);
  // blackboard
  {
    const rules = deep;
    b.push()
      .t(18.38, y + 1.75, -2)
      .ry(-PI / 2);
    b.use(mat('wood'), wp('#8a5a34'));
    b.box(0, -0.78, 0, 4.5, 1.56, 0.04);
    const t = paint('oldbd' + v, 1024, 340, (g, a, h) => {
      chalk(g, a, h, '#23332e');
      g.fillStyle = '#d8dcc8';
      g.textAlign = 'left';
      g.font = '50px "Permanent Marker"';
      if (rules) {
        ['1  It counts us.', '2  Warm lights lie.', '3  It hates bells.', '4  Don’t sit down.'].forEach((l, i) => g.fillText(l, 60, 78 + i * 72));
        g.lineWidth = 3;
        g.strokeStyle = '#c8ccb8';
        for (let i = 0; i < (v === 'hour' ? 36 : 35); i++) {
          const x = 610 + (i % 12) * 30,
            yy = 60 + Math.floor(i / 12) * 92;
          if (i % 5 === 4) {
            g.beginPath();
            g.moveTo(x - 126, yy + 48);
            g.lineTo(x - 14, yy + 6);
            g.stroke();
          } else {
            g.beginPath();
            g.moveTo(x, yy);
            g.lineTo(x + 2, yy + 54);
            g.stroke();
          }
        }
        g.font = '30px "Permanent Marker"';
        g.fillText('Wren C.', 880, 318);
        if (v === 'hour') {
          g.font = '22px "Permanent Marker"';
          g.fillText('T.M. was here. Doesn’t count.', 610, 322);
        }
      } else {
        g.fillText('Goodbye, school.', 80, 110);
        g.fillText('Goodbye, bell.', 80, 200);
        g.font = '34px "Permanent Marker"';
        g.fillText('Monday: new school, up the hill', 80, 280);
      }
    });
    b.use(mat(null, { map: t, rough: 0.95, key: 'ob' + v }));
    b.pic(0, 0, 0.045, 4.3, 1.4);
    b.pop();
    w.obj.board = V(18.2, y + 1.7, -2);
  }
  N.table(w, [16.6, y, -3.6, -PI / 2], 1.5, 0.75, 0.76, wp('#8a5a34'));
  w.obj.desk = V(16.6, y + 0.8, -3.6);
  const seat = (x: number, z: number) => {
    b.push()
      .t(x, y, z)
      .ry(PI / 2);
    b.use(mat('wood'), wp('#a8784a'));
    b.box(0, 0.62, 0.18, 0.6, 0.03, 0.42, { r: 0.008 });
    b.box(0, 0.5, 0.18, 0.54, 0.1, 0.36);
    b.box(0, 0.36, -0.34, 0.44, 0.03, 0.3);
    b.box(0, 0.42, -0.48, 0.44, 0.36, 0.025);
    b.use(mat('metal'), wp('#4a4a44'));
    for (const s of [1, -1]) {
      b.bar(s * 0.24, 0, 0.34, s * 0.24, 0.6, 0.3, 0.013, 5);
      b.bar(s * 0.2, 0, -0.44, s * 0.2, 0.4, -0.4, 0.013, 5);
      b.bar(s * 0.22, 0.02, 0.34, s * 0.2, 0.02, -0.44, 0.012, 5);
    }
    b.solid(0, 0, -0.06, 0.6, 0.66, 0.85, { nocam: true });
    b.pop();
  };
  for (let i = 0; i < 3; i++) for (const z of [-4.6, -3.1, -0.7, 0.9]) if (!(i === 2 && z === -3.1)) seat(10.9 + i * 1.6, z);
  {
    b.use(mat('metal'), wp('#3a3a36'));
    b.cyl(17.6, y, 0.6, 0.3, 0.3, 0.85, 16, { solid: true });
    b.cyl(17.6, y + 0.85, 0.6, 0.07, 0.07, 2.5, 10);
  }
  N.shelf(w, [10.4, y, 1.75, PI], 1.5, 1.2, { n: 3, seed: 12, col: wp('#7a5030') });
  if (v === 'deep') {
    w.light(13, y + 2.2, -2, '#5fb8a8', 9, 8.5);
    w.light(17, y + 2.2, -2, '#8ad8c4', 8, 6);
  } else if (v === 'flood') w.light(13.5, y + 2.4, -2, '#7a96c0', 8, 8);
  w.hide(11.6, -5.3, 0, true);
  w.hide(17.7, -5.3, 0, true);
  w.hide(14.4, 1.4, PI, true);
  w.mark('schoolin', 9.8, -2, PI / 2, y)
    .mark('schoolmid', 13.6, -1.9, PI / 2, y)
    .mark('board', 17.1, -1.6, PI / 2, y)
    .mark('desk', 15.7, -3.6, PI / 2, y)
    .mark('schoolback', 17.3, 1.3, 0, y)
    .mark('schoolrear', 17.3, 3.3, 0);
}
function church(w: World, v: OldV, y: number, wp: (c: string) => string) {
  const b = w.b,
    deep = v === 'deep' || v === 'hour',
    H = 4.7,
    sid = mat('siding'),
    pl = mat('plaster'),
    sc = deep ? '#a8bcae' : '#ece6d6',
    tr = deep ? '#94a898' : '#f4eede',
    o = (ops: N.Op[] = [], q: any = {}) => ({ y, in_: pl, ic: wp('#d8d2c0'), out: sid, oc: sc, trim: tr, ops, ...q });
  b.use(mat('stone'), deep ? '#8a9e94' : '#a8a498');
  b.box(0, -1, 31.2, 4.5, y + 0.99, 4.5);
  b.box(0, -1, 40.7, 10.1, y + 0.99, 14.7);
  b.use(mat('plank'), wp('#9a7850'));
  b.box(0, y - 0.02, 31.2, 4.3, 0.02, 4.3);
  b.box(0, y - 0.02, 40.7, 9.9, 0.02, 14.5);
  w.phys.box(0, 31.2, 4.4, 4.4, -1, y);
  w.phys.box(0, 40.7, 10, 14.6, -1, y);
  b.use(mat('stone'), deep ? '#8a9e94' : '#c0b8a8');
  for (let i = 0; i < 2; i++) b.box(0, -0.2, 28.7 - i * 0.35, 3, y + 0.02 - i * 0.16 + 0.18, 0.7);
  w.phys.ramp(0, 28.3, 3, 1.1, 0, y, PI);
  // tower room
  N.wall(w, -2.2, 29, 2.2, 29, H, o([{ u: 2.2, w: 1.7, k: 'arch', y1: 2.6 }]));
  N.wall(w, -2.2, 33.4, -2.2, 29, H, o([{ u: 2.2, w: 0.7, k: 'win', y0: 1.4, y1: 2.9 }]));
  N.wall(w, 2.2, 29, 2.2, 33.4, H, o([{ u: 2.2, w: 0.7, k: 'win', y0: 1.4, y1: 2.9 }]));
  N.wall(w, -5, 33.4, 5, 33.4, H, o([{ u: 5, w: 1.8, k: 'arch', y1: 2.6 }]));
  N.wall(w, -5, 48, -5, 33.4, H, o([2.4, 5.6, 8.8, 12].map((u) => ({ u, w: 0.95, k: 'win' as const, y0: 1.1, y1: 3.5 }))));
  N.wall(w, 5, 33.4, 5, 48, H, o([2.6, 5.8, 9, 12.2].map((u) => ({ u, w: 0.95, k: 'win' as const, y0: 1.1, y1: 3.5 }))));
  N.wall(w, 5, 48, -5, 48, H, o([{ u: 5, w: 1.6, k: 'win', y0: 1.8, y1: 4.1 }]));
  // plank ceiling in the tower with the rope hole, open belfry above
  b.use(mat('plank'), wp('#8a6a48'));
  for (const [a, c, d, e] of [
    [-2.1, -0.35, 29.1, 33.3],
    [0.35, 2.1, 29.1, 33.3],
    [-0.35, 0.35, 29.1, 30.7],
    [-0.35, 0.35, 31.5, 33.3],
  ])
    b.box((a + c) / 2, y + H, (d + e) / 2, c - a, 0.08, e - d);
  b.use(sid, sc);
  for (const s of [1, -1]) {
    b.box(s * 2.15, y + H, 31.2, 0.16, 5.2, 4.5);
    b.box(0, y + H, 31.2 + s * 2.15, 4.5, 5.2, 0.16);
  }
  b.use(mat(null, { rough: 0.6, key: 'wpaint' }), tr);
  b.box(0, y + H + 5.1, 31.2, 5, 0.2, 5);
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * 1.95, y + H + 5.3, 31.2 + sz * 1.95, 0.5, 3.2, 0.5);
  for (let i = 0; i < 6; i++) {
    b.box(0, y + H + 5.4 + i * 0.16, 31.2 - 2.0, 3.6, 0.04, 0.16);
    b.box(0, y + H + 5.4 + i * 0.16, 31.2 + 2.0, 3.6, 0.04, 0.16);
    b.box(-2.0, y + H + 5.4 + i * 0.16, 31.2, 0.16, 0.04, 3.6);
    b.box(2.0, y + H + 5.4 + i * 0.16, 31.2, 0.16, 0.04, 3.6);
  }
  b.box(0, y + H + 8.5, 31.2, 5, 0.24, 5);
  b.use(mat('shingle'), deep ? '#4a5c56' : '#4c443e');
  b.push()
    .t(0, y + H + 8.7, 31.2)
    .ry(PI / 4);
  b.cyl(0, 0, 0, 3.4, 0.05, 6.4, 4);
  b.pop();
  b.use(mat(null, { rough: 0.3, metal: 0.8 }), '#a8945a');
  b.bar(0, y + H + 15, 31.2, 0, y + H + 16.2, 31.2, 0.04, 6);
  b.sphere(0, y + H + 16.2, 31.2, 0.12, 0.12, 0.12, 10, 8);
  w.phys.box(0, 31.2, 4.6, 4.6, y + H, y + H + 9);
  {
    const g = new THREE.Group();
    g.position.set(0, y + H + 8.0, 31.2);
    const bb = new (b.constructor as any)();
    bb.use(mat(null, { rough: 0.35, metal: 0.85, env: 1.2 }), deep ? '#6a8a78' : '#b08a4a');
    bb.lathe(
      0,
      -1.62,
      0,
      [
        [0.78, 0],
        [0.74, 0.06],
        [0.6, 0.22],
        [0.5, 0.55],
        [0.45, 0.95],
        [0.36, 1.2],
        [0.14, 1.32],
        [0.001, 1.34],
      ],
      32,
    );
    bb.use(mat('wood'), '#5a4028');
    bb.box(0, -0.3, 0, 1.6, 0.24, 0.24);
    bb.use(mat('metal'), '#3a3a36');
    bb.bar(0, -0.5, 0, 0, -1.6, 0, 0.03, 6);
    bb.sphere(0, -1.62, 0, 0.12, 0.14, 0.12, 10, 8);
    bb.build(g);
    g.traverse((m: any) => (m.castShadow = true));
    w.scene.add(g);
    w.obj.bell = g;
    w.obj.bellA = 0;
    w.obj.bellV = 0;
    w.obj.bellDrive = false;
    const rp = new THREE.Group();
    rp.position.set(0, 0, 31.1);
    const rb = new (b.constructor as any)();
    rb.use(mat(null, { rough: 1, key: 'rope' }), deep ? '#7a8a70' : '#c8b48a');
    rb.cyl(0, y + 0.75, 0, 0.022, 0.018, H + 6, 8, { cap: false });
    rb.use(mat('fabric'), deep ? '#6a4a44' : '#a83a2c');
    rb.cyl(0, y + 1.1, 0, 0.032, 0.032, 0.5, 10);
    rb.use(mat(null, { rough: 1, key: 'rope' }), deep ? '#7a8a70' : '#c8b48a');
    rb.sphere(0, y + 0.74, 0, 0.045, 0.06, 0.045, 10, 8);
    rb.build(rp);
    w.scene.add(rp);
    w.obj.rope = rp;
    w.obj.ropeP = V(0, y + 1.35, 31.1);
    w.ups.push((dt) => {
      if (!w.obj.bellDrive) {
        w.obj.bellV += (-7.5 * Math.sin(w.obj.bellA) - 0.22 * w.obj.bellV) * dt;
        w.obj.bellA += w.obj.bellV * dt;
      }
      g.rotation.x = w.obj.bellA;
      rp.position.y = -0.34 * Math.max(0, -w.obj.bellA) * 1.6 + 0.3 * Math.max(0, w.obj.bellA);
    });
  }
  // nave: pews, a plain table, lamps
  b.use(mat('shingle'), deep ? '#4a5c56' : '#4c443e');
  b.push().t(0, y + H, 40.7);
  b.prism(
    [
      [-5.5, 0],
      [5.5, 0],
      [0, 4.2],
    ],
    -7.4,
    7.4,
  );
  b.pop();
  b.use(mat('plank'), wp('#8a6a48'));
  b.box(0, y + H - 0.02, 40.7, 10, 0.06, 14.6);
  w.phys.box(0, 40.7, 10, 14.6, y + H, y + H + 1);
  for (let i = 0; i < 6; i++)
    for (const s of [1, -1]) {
      const z = 36.2 + i * 1.5;
      b.use(mat('wood'), wp('#8a5a34'));
      b.box(s * 2.75, y + 0.42, z, 3.2, 0.05, 0.4);
      b.box(s * 2.75, y, z + -0.2, 3.2, 0.95, 0.05);
      b.box(s * 1.17, y, z - 0.02, 0.06, 0.8, 0.5);
      b.box(s * 4.33, y, z - 0.02, 0.06, 0.8, 0.5);
      w.phys.box(s * 2.75, z, 3.25, 0.5, y, y + 0.9, 0, { nocam: true });
    }
  b.use(mat('plank'), wp('#8a6a48'));
  b.box(0, y, 46.6, 7, 0.22, 2.4);
  w.phys.box(0, 46.6, 7, 2.4, 0, y + 0.22);
  N.table(w, [0, y + 0.22, 46.6, 0], 2, 0.8, 0.95, wp('#8a5a34'));
  if (deep) {
    w.light(0, y + 2.6, 31.2, '#7ad0c0', 9, 7);
    w.light(0, y + 3, 39, '#5fb8a8', 10, 10);
  } else if (v === 'bell') {
    w.light(-1.5, y + 1.3, 32.2, '#ffb070', 7, 7, { fl: 'fire' });
    const l = w.b;
    l.use(mat(null, { rough: 0.4, metal: 0.6 }), '#3a3a34');
    l.box(-1.7, y, 32.4, 0.4, 0.7, 0.4);
    const lb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), glow('#ffb060', 7));
    lb.position.set(-1.7, y + 0.86, 32.4);
    w.scene.add(lb);
    const h = halo('#ffb060', 0.9, 0.7);
    h.position.copy(lb.position);
    w.scene.add(h);
  }
  w.mark('tower', 0, 30.3, 0, y)
    .mark('rope', 0, 30.62, 0, y)
    .mark('ropeside', 1.1, 31.3, -PI / 2, y)
    .mark('ropeback', 0, 31.75, PI, y)
    .mark('churchdoor', 0, 27.4, 0, 0)
    .mark('nave', 0, 34.6, 0, y)
    .mark('pew', 0, 38.4, 0, y);
}
void fit;
