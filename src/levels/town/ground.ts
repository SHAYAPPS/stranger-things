// What you walk on: the ground, the roads, the pavements, the way up the hill.
import * as THREE from 'three';
import type { World } from '../../core/world';
import { mat } from '../../gfx/materials';
import * as X from '../../kit/ext';
import { cut, fit, F, lay, stick } from '../../kit/signs';
import { lath, small, timber } from '../../kit/shade';
import { height, MESH, NET, PATH, run, TRACK, type Town } from './plan';
import { fbm, lerp, noise2, PI, rng, smooth } from '../../core/util';
const inside = (x: number, z: number, a: number[]) => x > a[0] && x < a[2] && z > a[1] && z < a[3];
/** gravel, and what it is */
const GRAVEL = [
  /* the alley, and the lane behind the hill side */ [-62.6, 4.6, 56.5, 9.4],
  [-62, -36.4, 80, -28],
  /* the lot with the boat; the start of the path */ [4, -29, 13.5, -20],
  [22.4, -29, 28.3, -20],
  /* Ray's forecourt and yard; under the swings */ [-78, -20, -69, -3.5],
  [-99, -17, -86, -7],
  [58, 8, 69, 17],
  /* the county's yard */ [50, -68, 66, -56],
];
const PAVED = [
  [-62, -22, 80, -16.6],
  [-62, -7.4, 55, 5],
  /* in front of the school */ [87, -26, 97, 2],
];
const dist = (x: number, z: number, p: number[][]) => {
  let d = 1e9;
  for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i],
      bx = p[i + 1][0] - ax,
      bz = p[i + 1][1] - az,
      t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
    d = Math.min(d, Math.hypot(x - ax - bx * t, z - az - bz * t));
  }
  return d;
};
export const onPath = (x: number, z: number) => Math.min(dist(x, z, PATH), dist(x, z, TRACK) - 0.8);
/** what footsteps sound like */
export const surf = (x: number, z: number) =>
  Math.abs(z - 40) < 3.6 || (Math.abs(z + 12) < 4.6 && x > -70 && x < 88) || Math.abs(x + 66) < 3.2 || Math.abs(x - 84) < 3.2
    ? 'road'
    : (z > -20.5 && z < -3.5 && x > -62.2 && x < 80.2) || Math.abs(z - 34.6) < 1.2 || Math.abs(z - 47.5) < 2 || inside(x, z, PAVED[2])
      ? 'tile'
      : z > 51 || GRAVEL.some((g) => inside(x, z, g)) || (z < -20 && onPath(x, z) < 1)
        ? 'gravel'
        : 'leaves';
/** how far inside the nearest of these rectangles; below zero outside */
const within = (x: number, z: number, l: number[][]) => {
  let d = -1e9;
  for (const a of l) d = Math.max(d, Math.min(x - a[0], a[2] - x, z - a[1], a[3] - z));
  return d;
};
export function ground(T: Town) {
  const { w } = T,
    shade = (x: number, z: number, c: THREE.Color, k = 1) => c.setRGB(1, 1, 1).multiplyScalar((0.9 + 0.3 * noise2(x * 0.24, z * 0.24)) * k);
  w.phys.height = height;
  w.surf = surf;
  X.soil(
    w,
    NET,
    MESH,
    [
      { m: mat('pebbles'), f: (x, z) => z - 51.4 + (noise2(x * 0.4, 9) - 0.5) * 1.4, tint: (x, z, c) => shade(x, z, c) },
      { m: mat('dirt'), f: (x, z) => within(x, z, GRAVEL) + (noise2(x * 0.6, z * 0.6) - 0.5) * 1.1, tint: (x, z, c) => shade(x, z, c) },
      { m: mat('concrete'), f: (x, z) => within(x, z, PAVED), tint: (x, z, c) => shade(x, z, c, 0.92) },
      {
        /* fallen leaves: in the woods, and in drifts on the lawns, thin at the edge */
        m: mat('leaves'),
        f: (x, z) => (z < -36 ? 0.5 - run(x, z) : (fbm(x * 0.09, z * 0.09 + 3, 3) - 0.56) * 4) + (noise2(x * 0.5, z * 0.5) - 0.5) * 0.22,
        tint: (x, z, c, f) => {
          shade(x, z, c);
          const k = 1 - smooth(0, 0.3, f);
          c.r *= 1 - 0.22 * k;
          c.b *= 1 - 0.1 * k;
        },
      },
      {
        m: mat('grass'),
        tint: (x, z, c) => {
          shade(x, z, c);
          /* nobody has mown the ski hill since it closed: straw and rust */
          const k = z < -34 ? run(x, z) * smooth(-34, -44, z) : 0,
            d = z < -34 ? 0 : smooth(0.44, 0.56, fbm(x * 0.09, z * 0.09 + 3, 3));
          c.r *= lerp(1, 1.42, Math.max(k, d));
          c.g *= lerp(1, 1.14, k);
          c.b *= lerp(1, 0.86, k);
        },
      },
    ],
    -0.02,
  );
  roads(T);
  path(T);
}
function roads(T: Town) {
  const { w, b } = T,
    A = mat('asphalt', { bump: 0.45 }),
    con = mat('concrete'),
    shore = [
      [-120, 40],
      [150, 40],
    ],
    main = [
      [-66, -12],
      [84, -12],
    ],
    third = [
      [-66, 40],
      [-66, -118],
    ],
    school = [
      [84, 40],
      [84, -118],
    ];
  X.strip(w, shore, 7, { m: A, y: 0.02 });
  X.strip(w, main, 9.2, { m: A, y: 0.028 });
  X.strip(w, third, 6.6, { m: A, y: 0.024 });
  X.strip(w, school, 6.6, { m: A, y: 0.024 });
  X.strip(w, TRACK, 3, { m: mat('dirt'), y: 0.05, crown: 0.02, col: '#d8c8b0' });
  /* the station's parking lot */
  X.strip(
    w,
    [
      [-66, -42],
      [-79, -42],
    ],
    10,
    { m: A, y: 0.03, crown: 0 },
  );
  for (const l of [
    shore,
    [
      [-62, -12],
      [80, -12],
    ],
    [
      [-66, 34],
      [-66, -5],
    ],
    [
      [84, 34],
      [84, -5],
    ],
    [
      [-66, -19],
      [-66, -84],
    ],
    [
      [84, -19],
      [84, -84],
    ],
  ])
    X.dashes(w, l, {});
  const cast = b.cast;
  b.cast = false;
  const white = mat(null, { rough: 0.8, decal: true, key: 'line' }),
    slab = (x: number, z: number, W: number, D: number, y = 0.085, c = '#c9c6b8') => {
      b.use(white, c);
      b.quad([x - W / 2, y, z + D / 2], [x + W / 2, y, z + D / 2], [x + W / 2, y, z - D / 2], [x - W / 2, y, z - D / 2]);
    };
  /* the school crossing, painted by the county every August and gone by Easter */
  for (let i = 0; i < 9; i++) slab(81.6 + i * 0.62, -12, 0.34, 2.6, 0.09, i % 3 ? '#cfccbe' : '#b8b5a6');
  for (let i = 0; i < 9; i++) slab(77.6, -15.9 + i * 0.98, 2.2, 0.46, 0.09, '#c4c1b2');
  /* stop lines */
  slab(-61.4, -14.4, 0.4, 3.8);
  slab(79.2, -9.4, 0.4, 3.8);
  slab(-67.6, 35.2, 2.6, 0.4);
  slab(82.4, 35.2, 2.6, 0.4);
  /* parking places, both sides: a tick for each */
  for (let x = -56; x < 74; x += 6.4) {
    if (Math.abs(x + 7) > 11 || x < -15) slab(x, -15.5, 0.1, 2.0, 0.07, '#a8a596');
    slab(x + 2.2, -8.5, 0.1, 2.0, 0.07, '#a8a596');
  }
  /* covers and drains */
  const lid = cut('manhole', 90, 90, (g, a) => {
      g.fillStyle = '#3a3b3a';
      g.beginPath();
      g.arc(a / 2, a / 2, a / 2 - 2, 0, 7);
      g.fill();
      g.fillStyle = '#55564f';
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (Math.hypot(i - 2.5, j - 2.5) < 2.7) g.fillRect(16 + i * 10, 16 + j * 10, 6, 6);
      g.fillStyle = '#6a6a60';
      fit(g, 'MARROW 1951', a / 2, a / 2 + 1, a * 0.8, 11, F.ov, 800);
    }),
    drain = cut('drain', 90, 50, (g, a, h) => {
      g.fillStyle = '#4a4a46';
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#121413';
      for (let i = 0; i < 9; i++) g.fillRect(5 + i * 9.4, 5, 5, h - 10);
    });
  for (const [x, z] of [
    [-37, -12.9],
    [9.6, -11.2],
    [49, -12.6],
    [-66.8, 1],
    [0, 39.2],
    [71, 40.8],
  ])
    lay(b, lid, x, 0.092, z, 0.7, 0.7);
  for (const x of [-33, 1.8, 39]) for (const s of [-16.45, -7.55]) lay(b, drain, x, 0.075, s, 0.8, 0.44);
  b.cast = cast;
  // kerbs and pavements
  const pave = (x0: number, x1: number, z0: number, z1: number, y = 0.14) => {
    const n = Math.ceil((x1 - x0) / 15);
    for (let i = 0; i < n; i++) {
      const a = lerp(x0, x1, i / n),
        c = lerp(x0, x1, (i + 1) / n);
      small(b, () => b.use(con, '#e4ded0').box((a + c) / 2, -0.2, (z0 + z1) / 2, c - a, y + 0.2, z1 - z0));
    }
    w.phys.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, -1, y, 0, { nocam: true });
  };
  pave(-62, 80, -20.2, -16.8);
  pave(-62, 80, -7.2, -3.8);
  pave(-62, 80, 33.8, 35.6, 0.1);
  pave(-118, -70, 33.8, 35.6, 0.1);
  pave(88, 134, 33.8, 35.6, 0.1);
  pave(-118, 134, 45.6, 49.4, 0.1);
  /* the town hall stands at the end of its own walk, the school has a wide one */
  pave(87.5, 90, -30, 24, 0.1);
  /* a yellow curb by the hydrant, where the pastor parks */
  b.use(mat(null, { rough: 0.62, key: 'wpaint' }), '#c8a028');
  b.box(20, 0.0, -16.79, 4, 0.145, 0.06);
}
/** up the hill: a trodden path, logs across it where it is steep, a rope to hold on to, and a sign at the bottom */
function path(T: Town) {
  const { w, b } = T,
    cast = b.cast,
    r = rng(12);
  b.cast = false;
  X.strip(w, PATH, 1.5, { m: mat('dirt'), y: 0.045, crown: 0.01, col: '#c8b8a0', step: 1.5 });
  const wood = timber();
  /* how many steps there are is painted on the sign, and some people count */
  let n = 0;
  for (let i = 1; i < PATH.length - 1; i++) {
    const [ax, az] = PATH[i],
      [bx, bz] = PATH[i + 1],
      L = Math.hypot(bx - ax, bz - az),
      yaw = Math.atan2(bx - ax, bz - az);
    let post: THREE.Vector3 | null = null;
    for (let s = 0.5; s < L; s += 0.6) {
      const x = lerp(ax, bx, s / L),
        z = lerp(az, bz, s / L),
        rise = height(lerp(ax, bx, (s + 0.4) / L), lerp(az, bz, (s + 0.4) / L)) - height(lerp(ax, bx, (s - 0.4) / L), lerp(az, bz, (s - 0.4) / L));
      if (Math.abs(rise) < 0.17) continue;
      n++;
      b.push()
        .t(x, height(x, z) + 0.02, z)
        .ry(yaw + r.r(-0.05, 0.05));
      b.use(wood, r.pick(['#8a7458', '#7c6850', '#94805f']));
      lath(b, 0, -0.05, 0, 1.6, 0.13, 0.15, 'fklrt');
      b.pop();
    }
    /* rope on the downhill side of the steep legs */
    if (i > 1 && i < 7)
      for (let s = 0.8; s < L; s += 3.4) {
        const x = lerp(ax, bx, s / L) + Math.cos(yaw) * 0.95,
          z = lerp(az, bz, s / L) - Math.sin(yaw) * 0.95,
          y = height(x, z);
        b.use(wood, '#7a664c');
        b.cyl(x, y - 0.3, z, 0.05, 0.045, 1.25, 6, { solid: { nocam: true } });
        const p = new THREE.Vector3(x, y + 0.86, z);
        if (post) {
          b.use(mat(null, { rough: 0.9, key: 'rope' }), '#a89878');
          const q = post;
          b.tube(
            [0, 0.25, 0.5, 0.75, 1].map((t) => [lerp(q.x, p.x, t), lerp(q.y, p.y, t) - 0.5 * t * (1 - t), lerp(q.z, p.z, t)]),
            0.014,
            4,
            false,
          );
        }
        post = p;
      }
  }
  /* the arch at the foot of it */
  b.push().t(25.3, 0, -21.4);
  b.use(wood, '#6a5238');
  for (const s of [1, -1]) b.box(s * 1.5, 0, 0, 0.16, 2.75, 0.16, { rot: true, solid: { nocam: true } });
  b.box(0, 2.72, 0, 3.5, 0.16, 0.2);
  b.box(0, 2.02, 0.02, 2.84, 0.62, 0.06);
  const c = cut('overlook', 560, 120, (g, a, h) => {
    g.fillStyle = '#4a3622';
    g.fillRect(0, 0, a, h);
    g.fillStyle = '#f0dfb0';
    fit(g, 'Overlook', a / 2, 46, a * 0.7, 62, F.cap);
    fit(g, `${n} steps. The Ahos say ${n + 3}.`, a / 2, 96, a * 0.88, 26, F.mk);
  });
  stick(b, c, 0, 2.33, 0.056, 2.7, 0.58);
  b.pop();
  /* the lawn beside it is kept short by nobody */
  T.keep.push([22.4, -36, 28.4, -20]);
  void PI;
  b.cast = cast;
}
export const steps = (w: World, x: number, z: number, W: number, y0: number, y1: number, L: number, yaw = 0, col = '#c8c0b0') => {
  /* stone steps going down towards +z: from y0 at (x, z) to y1 after L meters */
  const b = w.b,
    n = Math.max(2, Math.round((y0 - y1) / 0.17));
  b.push().t(x, 0, z).ry(yaw);
  b.use(mat('concrete'), col);
  for (let i = 0; i < n; i++) {
    const t = i / n,
      y = lerp(y0, y1, (i + 1) / n);
    b.box(0, y1 - 0.6, (t + 0.5 / n) * L, W, y - y1 + 0.6, L / n + 0.01);
  }
  const p = b.world(0, 0, L / 2),
    e = b.M.elements;
  w.phys.ramp(p.x, p.z, W, L, y0, y1, Math.atan2(-e[2], e[0]));
  b.pop();
};
