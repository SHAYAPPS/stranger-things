// The ground of Old Marrow: the hill, the road, lawns that somebody mows, the houses up the slopes, and in 1951 the whole valley.
import * as THREE from 'three';
import { mat } from '../../gfx/materials';
import { Builder } from '../../gfx/builder';
import { Flora } from '../../kit/flora';
import * as X from '../../kit/ext';
import { C, clamp, fbm, lerp, noise2, PI, rng, smooth, TAU } from '../../core/util';
import { E } from '../../core/engine';
import { walked } from '../shore/road';
import { type Town, matt, paint_, sparks } from './common';
export function ground(T: Town) {
  const { w, b, v, deep } = T,
    bell = v === 'bell';
  w.phys.height = (x, z) => {
    let h = smooth(-34, -84, z) * 9;
    const a = Math.abs(x);
    h += smooth(24, 46, a) * 9 * (bell ? 1 - 0.55 * smooth(30, 74, z) : 1) + (bell ? -smooth(50, 96, z) * 7 : smooth(50, 70, z) * 8);
    h += (fbm(x * 0.06, z * 0.06, 4) - 0.5) * 1.6 * smooth(20, 32, a);
    if (deep) h += (fbm(x * 0.35, z * 0.35, 3) - 0.5) * 0.07 * smooth(6, 9, a);
    return h;
  };
  w.phys.bounds = [-27, -80, 27, 50];
  w.surf = (x, z) => {
    const inn =
      (x < -8.4 && x > -17.6 && z > -30.6 && z < -21.4) || (x > 8.4 && x < 18.6 && z > -6.1 && z < 2.1) || (Math.abs(x) < 5 && z > 29 && z < 48);
    return inn ? 'wood' : deep ? 'silt' : Math.abs(x) < 3.4 ? 'road' : v === 'flood' ? 'water' : 'grass';
  };
  const col = C('#fff'),
    g1 = mat('grass'),
    g2 = mat('leaves'),
    dirt = mat('dirt'),
    gt = deep ? C(v === 'hour' ? '#c4ccb0' : '#a4bcae') : bell ? C('#d8c8a0') : C('#ffffff'),
    cast = b.cast;
  b.cast = false;
  const far = (x: number, z: number) => Math.abs(x) > 27 || z < -78 || z > 50;
  X.terrain(
    w,
    [-48, -92, 48, 70],
    2,
    (x, z) => {
      if (Math.abs(x) < 5.4 && z < 24) return dirt;
      if (deep) return far(x, z) ? g2 : g1;
      return fbm(x * 0.1, z * 0.1, 3) > 0.56 ? g2 : g1;
    },
    (x, z) => col.copy(gt).multiplyScalar(0.82 + 0.4 * noise2(x * 0.26, z * 0.26)),
    -0.02,
  );
  const A = deep ? mat('silt') : mat('asphalt', { bump: 0.45 }),
    rc = v === 'hour' ? '#e4dcc4' : deep ? '#d2dccb' : bell ? '#ffffff' : '#ffffff';
  X.strip(
    w,
    [
      [0, -92],
      [0, 21],
    ],
    6.6,
    { m: A, y: 0.03, col: rc, edge: deep ? 0.92 : 0.8 },
  );
  X.dashes(
    w,
    [
      [0, -90],
      [0, 18],
    ],
    { col: deep ? '#8f8a5a' : '#d8d0b0', len: 2, gap: 4 },
  );
  X.strip(
    w,
    [
      [-9, 23],
      [9, 23],
    ],
    6,
    { m: A, y: 0.034, crown: 0, col: rc, edge: deep ? 0.92 : 0.8 },
  );
  // the last of the road, down to the church door
  X.strip(
    w,
    [
      [0, 25.6],
      [0, 28.4],
    ],
    3.2,
    { m: mat('stone'), y: 0.036, crown: 0, col: T.stone },
  );
  b.cast = cast;
  walked(w, [
    { from: [0, -92], to: [0, 21], wd: 6.6 },
    { from: [-9, 23], to: [9, 23], wd: 6, y: 0.034, crown: 0 },
    { from: [0, 25.6], to: [0, 28.4], wd: 3.2, y: 0.036, crown: 0 },
  ]);
  const con = mat('concrete'),
    cc = deep ? '#c8ccba' : '#d8d2c4';
  for (const s of [1, -1])
    for (let z = -40; z < 20; z += 10) {
      b.use(con, cc);
      b.box(s * 4.6, -0.2, z + 5, 1.9, 0.3, 9.96);
      w.phys.box(s * 4.6, z + 5, 1.9, 10, -1, 0.1, 0, { nocam: true });
    }
}
/** flat stones from the sidewalk to a doorstep */
export function walk(T: Town, x0: number, z0: number, x1: number, z1: number, seed = 1) {
  const { w, b } = T,
    L = Math.hypot(x1 - x0, z1 - z0),
    n = Math.max(2, Math.round(L / 0.72)),
    r = rng(seed * 7 + 2),
    c = b.cast;
  b.cast = false;
  b.use(mat('stone'), T.stone);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      x = lerp(x0, x1, t) + r.r(-0.07, 0.07),
      z = lerp(z0, z1, t) + r.r(-0.07, 0.07);
    b.push()
      .t(x, w.phys.height(x, z) - 0.05, z)
      .ry(r() * 3);
    b.cyl(0, 0, 0, r.r(0.3, 0.38), r.r(0.28, 0.35), 0.085, 7);
    b.pop();
  }
  b.cast = c;
}
/** trees with their leaves on, mown grass, leaves in heaps because somebody rakes */
export function green(T: Town) {
  const { w, b, v, deep } = T,
    bell = v === 'bell',
    f = new Flora(w),
    r = rng(1951),
    bare = v === 'flood',
    pal = deep
      ? [
          ['#c46a34', '#d9843c', '#a84e2c'],
          ['#d2a04a', '#c08a3a', '#e0b65c'],
          ['#a8462e', '#c05c34', '#8a3626'],
        ]
      : bell
        ? [
            ['#e8742a', '#f0902f', '#d0521f'],
            ['#f0b23a', '#e8982a', '#f8c850'],
            ['#cc4426', '#e06428', '#a83420'],
          ]
        : null;
  let i = 0;
  const maple = (x: number, z: number, h: number, seed: number) => f.maple(x, z, { h, seed, bare, pal: pal ? pal[i++ % 3] : undefined });
  maple(-7.5, 28.5, 9, 5);
  maple(7.8, 21, 8, 9);
  for (const [x, z] of [
    [-7.4, -18.5],
    [7.4, -23.6],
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
    maple(x, z, r.r(6, 9), x * 3 + z);
  for (let i = 0; i < (deep ? 40 : 54); i++) {
    const a = r() * TAU,
      R = r.r(27, 44),
      x = Math.cos(a) * R * 0.9,
      z = -14 + Math.sin(a) * R * 1.55;
    if (Math.abs(x) < 7 || FAR.some(([fx, fz]) => Math.hypot(x - fx, z - fz) < 6.4)) continue;
    if (bell && z > 40 && Math.abs(x) < 26) continue;
    r() < 0.56 ? f.pine(x, z, { h: r.r(7, 13), seed: i }) : maple(x, z, r.r(6, 9), i);
  }
  const house = (x: number, z: number) =>
    (x < -8 && x > -18 && z > -31 && z < -21) ||
    (x > 8 && x < 19 && z > -7 && z < 3) ||
    (Math.abs(x) < 6 && z > 28) ||
    (x < -8.6 && z > -0.6 && z < 20.6) ||
    (x > 8 && x < 19 && z > -21.5 && z < -11);
  if (deep) {
    f.grass([-26, -70, 26, 48], 2300, (x, z) => Math.abs(x) < 5.8 || house(x, z), ['#5a7a58', '#6a8a5e', '#7c8f5a', '#4c6c56'], 0.3);
    f.litter([-24, -50, 24, 48], 460, (x, z) => (Math.abs(x) < 5.7 && z < 20) || house(x, z));
  } else {
    f.grass([-26, -70, 26, 48], 2600, (x, z) => Math.abs(x) < 5.8 || house(x, z), bell ? ['#a88a3c', '#c0a050', '#8a7c3c', '#b89a48'] : undefined);
    f.litter([-24, -50, 24, 48], 1300, () => false);
  }
  // raked together, and nobody has jumped in
  if (deep || bell)
    for (const [x, z, k] of [
      [-6.5, -19.6, 0.7],
      [6.6, 5.2, 0.62],
      [6.8, 19.4, 0.8],
      [-6.2, 27.2, 0.7],
      [8.2, -24.6, 0.66],
    ]) {
      X.leafpile(w, x, z, k);
      f.litter([x - k, z - k, x + k, z + k], 34);
    }
  X.picket(
    w,
    [
      [-8, -20.4],
      [-20, -20.4],
    ],
    { h: 0.9, col: deep ? '#dfe4d2' : '#ddd6c4' },
  );
  X.picket(
    w,
    [
      [8.4, -7.4],
      [20, -7.4],
    ],
    { h: 0.9, col: deep ? '#dfe4d2' : '#ddd6c4' },
  );
  X.boards(
    w,
    [
      [8, 4],
      [18, 4],
    ],
    1.7,
    deep ? '#8a8a76' : '#8a7c68',
  );
  f.done();
}
/** x, z, yaw, floors, colour: the houses further up. Nobody can go there, but somebody has a lamp on */
export const FAR: [number, number, number, number, string][] = [
  [-33, -44, 1.45, 2, '#c8b898'],
  [-31.5, -17, 1.6, 1, '#a8b4a8'],
  [-36, -1.5, 1.5, 2, '#d4ccb8'],
  [-31, 9.5, 1.65, 1, '#b88a6a'],
  [-35, 27, 1.8, 2, '#c4c4ac'],
  [-28, 40.5, 2.1, 1, '#cfc4a4'],
  [33, -47, -1.5, 1, '#c4ab84'],
  [32, -25, -1.55, 2, '#b8bca8'],
  [36, -7, -1.6, 2, '#ccb8a0'],
  [31.5, 6.5, -1.5, 1, '#a89c88'],
  [35, 22, -1.7, 2, '#d0c8b0'],
  [28.5, 39, -2.1, 1, '#b4a48c'],
];
export function farHouses(T: Town) {
  const { w, b, deep, v } = T,
    r = rng(1912),
    roofs = ['#6a5c50', '#5a4c48', '#4c5450', '#6a4a3c'],
    lamps = ['paneA', 'paneB', 'paneD', 'paneC'];
  FAR.forEach(([x, z, a, fl, c], k) => {
    const W = r.r(7, 9),
      D = r.r(6.4, 7.6),
      H = 0.5 + 2.75 * fl,
      y = w.phys.height(x, z),
      ax = r() < 0.5,
      sp = ax ? D : W,
      ln = ax ? W : D,
      rise = (sp / 2) * 0.72;
    b.push().t(x, y, z).ry(a);
    b.use(mat('stone'), T.stone);
    b.box(0, -2.4, 0, W - 0.05, 2.9, D - 0.05);
    b.use(mat('siding'), T.wp(c));
    b.box(0, 0.5, 0, W, H - 0.5, D);
    b.push().t(0, H, 0);
    if (ax) b.ry(PI / 2);
    b.prism(
      [
        [-sp / 2, 0],
        [sp / 2, 0],
        [0, rise],
      ],
      -ln / 2,
      ln / 2,
    );
    b.use(mat('shingle'), T.wp(roofs[k % 4]));
    for (const s of [1, -1]) {
      b.push()
        .t(s * (sp / 4 + 0.2), rise / 2 - 0.09, 0)
        .rz(-s * Math.atan(0.72));
      b.box(0, -0.02, 0, Math.hypot(sp / 2 + 0.4, rise + 0.29), 0.1, ln + 0.7);
      b.pop();
    }
    b.pop();
    b.use(mat('brick'));
    b.box(W * 0.28, H, -D * 0.12, 0.7, rise + 1.1, 0.6);
    b.use(paint_(), T.trim);
    const px = r.r(-0.1, 0.1) * W;
    b.box(px, 0.5, D / 2, 1.05, 2.1, 0.06);
    // a porch: a roof on four sticks is enough at this distance
    b.box(0, 2.85, D / 2 + 0.8, W * 0.8, 0.12, 1.7);
    for (const s of [-0.38, -0.12, 0.12, 0.38]) b.box(s * W, 0, D / 2 + 1.5, 0.1, 2.85, 0.1);
    b.box(0, 0.2, D / 2 + 0.8, W * 0.8, 0.3, 1.7);
    const win = (wx: number, wy: number, on: boolean) => {
      b.use(paint_(), T.trim);
      b.box(wx, wy - 0.08, D / 2 + 0.01, 1.14, 1.56, 0.05);
      b.use(mat(null, { rough: 0.05, metal: 0.4, env: 1.6, key: 'glassdark' }), '#0a1012');
      b.pic(wx, wy + 0.7, D / 2 + 0.04, 0.94, 1.36);
      if (on && deep) T.panes.add(b, r.pick(lamps), wx, wy + 0.7, D / 2 + 0.05, 0.94, 1.36, 1.5);
    };
    for (let f = 0; f < fl; f++) for (const s of [-0.3, 0.3]) win(s * W, 0.5 + 2.75 * f + 0.8, r() < (f ? 0.62 : 0.72));
    b.pop();
  });
}
/** The valley as it was in 1951: fields, woods, a river, and at the far end of it the dam, finished, a pale straight line. One draw for the land, one for the woods. */
export function valley(T: Town) {
  const { w } = T,
    b = new Builder(),
    r = rng(1951),
    base = w.phys.height,
    river = (z: number) => 26 * Math.sin((z - 70) * 0.012) + 10 * Math.sin(z * 0.031) - 6,
    H = (x: number, z: number) => {
      const a = Math.abs(x - lerp(0, river(z), smooth(60, 120, z))),
        s = smooth(60, 130, z);
      let h = base(clamp(x, -47, 47), clamp(z, -91, 69));
      h += smooth(46, 150, a) * 34 * (0.55 + 0.8 * fbm(x * 0.011 + 3, z * 0.011, 3)) + smooth(-90, -190, z) * 22;
      h += (fbm(x * 0.03, z * 0.03, 3) - 0.5) * 5 * smooth(44, 70, a);
      h -= s * 3.2 * smooth(60, 14, a) + 2.4 * s * smooth(9, 3, a);
      return h;
    },
    fields = ['#d8b45c', '#b8a04c', '#8c7a44', '#7c5a3a', '#94a052', '#c8a058'],
    wood = ['#b0522a', '#c98432', '#d8a03c', '#8a3c24', '#3c4c34', '#4a5638'],
    c = new THREE.Color(),
    N = 72,
    R = [46, 56, 68, 82, 98, 116, 136, 160, 190, 225, 270, 330];
  b.use(mat(null, { rough: 1, key: 'oldfar' }));
  const id: number[][] = [],
    woods: number[][] = [];
  R.forEach((q, j) => {
    id.push([]);
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * TAU,
        x = Math.sin(a) * q,
        z = -11 + Math.cos(a) * q * (j < 6 ? 1.75 - 0.11 * j : 1.2),
        h = H(x, z),
        e = 3,
        inside = Math.abs(x) < 47 && z > -91 && z < 69,
        cx = Math.floor((x + 9 * noise2(z * 0.05, 2)) / 27),
        cz = Math.floor((z + 9 * noise2(x * 0.05, 7)) / 31),
        k = Math.abs(cx * 7 + cz * 13) % fields.length,
        up = smooth(9, 20, h) + (fbm(x * 0.02 + 9, z * 0.02, 3) - 0.5) * 1.4;
      c.set(fields[k]).multiplyScalar(0.8 + 0.3 * noise2(x * 0.1, z * 0.1));
      if (up > 0.5) c.lerp(new THREE.Color(wood[Math.floor(noise2(x * 0.06, z * 0.06) * 5.99)]), 0.8);
      const dr = Math.abs(x - river(z));
      if (z > 74 && dr < 7) c.set('#ffd9a0').lerp(new THREE.Color('#c8a888'), clamp(dr / 7, 0, 1));
      b.col(c);
      id[j].push(b.v(x, h - (inside ? 1.2 : 0.05), z, H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e), 0, 0));
      if (j && !inside)
        for (let n = 0; n < 3; n++) {
          const tx = x + r.r(-1, 1) * q * 0.06,
            tz = z + r.r(-1, 1) * q * 0.09;
          if ((up > 0.42 || r() < 0.14) && !(Math.abs(tx) < 48 && tz > -92 && tz < 70) && Math.abs(tx - river(tz)) > 9 && q < 300)
            woods.push([tx, H(tx, tz), tz, q]);
        }
    }
  });
  for (let j = 0; j < R.length - 1; j++)
    for (let i = 0; i < N; i++) {
      const a = id[j][i],
        d = id[j][i + 1],
        e = id[j + 1][i],
        f = id[j + 1][i + 1];
      b.tri(a, e, f);
      b.tri(a, f, d);
    }
  b.cast = false;
  // the dam: everybody in this valley has watched it grow for three years
  const dz = 258,
    dy = H(river(dz), dz) - 3;
  b.use(mat(null, { rough: 1, key: 'oldfar' }));
  b.push()
    .t(river(dz), dy, dz)
    .ry(PI / 2);
  b.col('#e0cdb2');
  b.prism(
    [
      [-8, 0],
      [10, 0],
      [5, 33],
      [-1, 33],
    ],
    -96,
    96,
  );
  for (const s of [-34, 0, 34]) b.box(2, 33, s, 7, 7, 8);
  b.pop();
  // farms, a road on the far side, a second steeple that will stay dry
  b.col('#efe2cc');
  for (let i = 0; i < 11; i++) {
    const s = i % 2 ? 1 : -1,
      z = 78 + i * 15 + r.r(-5, 5),
      x = river(z) + s * r.r(20, 46),
      y = H(x, z);
    b.push()
      .t(x, y, z)
      .ry(r() * 3);
    b.col(i % 3 === 1 ? '#a84a34' : '#efe2cc');
    b.box(0, -1, 0, 7, 4.6, 5);
    b.prism(
      [
        [-2.8, 3.6],
        [2.8, 3.6],
        [0, 6.2],
      ],
      -3.7,
      3.7,
    );
    b.col('#5c4a40');
    b.box(6.5, -1, 2, 4, 3.4, 8);
    b.pop();
  }
  const g = b.build(w.scene);
  g.traverse((o: any) => {
    if (o.isMesh) o.receiveShadow = false;
  });
  // the woods: round heads and pointed ones, a few hundred of each
  const kinds = [new THREE.IcosahedronGeometry(1, 1), new THREE.ConeGeometry(0.62, 2.1, 6, 1)];
  kinds[0].translate(0, 0.7, 0);
  kinds[1].translate(0, 0.9, 0);
  const n = Math.min(woods.length, Math.round(900 * Math.max(0.5, E.q.dens))),
    o = new THREE.Object3D();
  kinds.forEach((ge, k) => {
    const cnt = ge.attributes.position.count;
    ge.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cnt * 3).fill(1), 3));
    const list = woods.filter((_, i) => i < n && (i % 7 < 2 ? 1 : 0) === k),
      m = new THREE.InstancedMesh(ge, mat(null, { rough: 1, key: 'oldfar' }), list.length);
    list.forEach(([x, y, z, q], i) => {
      const s = r.r(3, 5.4) * lerp(1, 1.9, smooth(60, 260, q));
      o.position.set(x, y - 0.6, z);
      o.rotation.set(0, r() * TAU, 0);
      o.scale.set(s, s * r.r(0.85, 1.25), s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(k ? r.pick(['#3a4c34', '#44543a', '#32402e']) : r.pick(wood)).multiplyScalar(r.r(0.8, 1.15)));
    });
    m.frustumCulled = false;
    w.scene.add(m);
  });
  // lights of the new town, where everybody is going
  const s: [number, number, number, number][] = [];
  for (let i = 0; i < 26; i++) {
    const x = r.r(70, 118),
      z = r.r(-60, 40);
    s.push([x, H(x, z) + 3, z, r.r(0.9, 1.7)]);
  }
  const k = sparks(w, s, '#ffc47a', 1.7);
  w.ups.push(() => (k.value = 0.15 + 0.85 * smooth(0.35, 0.8, w.obj.dusk ?? 0)));
}
