import * as THREE from 'three';
import { World, Env, LightDef } from '../core/world';
import { mat, glow } from '../gfx/materials';
import { lake } from '../gfx/sky';
import { motes, mist, Moths, halo, pool } from '../gfx/fx';
import { Flora } from '../kit/flora';
import * as X from '../kit/ext';
import { board, road, poster, missing, lantern, paint, fit, neon, F, age } from '../kit/signs';
import { parkedCar } from '../kit/cars';
import { E } from '../core/engine';
import { Builder } from '../gfx/builder';
import { C, fbm, lerp, noise2, PI, smooth, V, rng, TAU } from '../core/util';
export type TownV = 'dusk' | 'night' | 'fest' | 'late' | 'final';
const nightEnv = (o: any = {}): Env => ({
  sky: {
    top: '#0a1024',
    mid: '#1c2440',
    low: '#3a3448',
    stars: 0.6,
    cloud: 0.5,
    cloudCol: '#141a2a',
    cloudLit: '#3a3a50',
    moon: [-0.4, 0.5, 0.7],
    moonI: 0.9,
  },
  fog: { c: '#20263a', sun: '#3a3f58', d: 0.0075, k: 0.045, y: 0, max: 0.93 },
  sun: { c: '#9cb4e4', i: 1.7, dir: [-0.4, 0.62, 0.6] },
  hemi: { s: '#6478a8', g: '#4a4038', i: 1.75 },
  env: 0.95,
  wind: 0.8,
  wet: 0.35,
  rim: '#30406a',
  amb: 'night',
  post: { exposure: 1.32, bloom: 0.55, sat: 1.06, contrast: 1.06, shadow: '#70789a', high: '#94846c', vig: 0.5 },
  ...o,
});
const ENV: Record<TownV, Env> = {
  dusk: {
    sky: {
      top: '#2c3a6a',
      mid: '#a86a84',
      low: '#ff9a5c',
      sun: [-0.96, 0.02, 0.28],
      sunCol: '#ffa060',
      sunSize: 0.5,
      cloud: 0.65,
      cloudCol: '#6a4a74',
      cloudLit: '#ff9a70',
      stars: 0.12,
    },
    fog: { c: '#7a5a78', sun: '#e88a5c', d: 0.0058, k: 0.045, y: 0, max: 0.88 },
    sun: { c: '#ff9860', i: 1.7, dir: [-0.92, 0.2, 0.34] },
    hemi: { s: '#7a80b8', g: '#54404a', i: 1.35 },
    env: 0.8,
    wind: 1,
    rim: '#54406a',
    amb: 'town',
    post: { exposure: 1.02, bloom: 0.58, sat: 1.1, contrast: 1.05, shadow: '#7c7898', high: '#96826e', vig: 0.44 },
  },
  night: nightEnv(),
  late: nightEnv({
    sky: { top: '#141c3e', mid: '#4a3a62', low: '#a8605c', cloud: 0.6, cloudCol: '#2a2444', cloudLit: '#8a4a58', stars: 0.35 },
    hemi: { s: '#5c689a', g: '#3a2e34', i: 1.9 },
    fog: { c: '#3a3450', sun: '#8a5058', d: 0.0066, k: 0.045, y: 0, max: 0.9 },
  }),
  fest: nightEnv({ amb: 'fest', hemi: { s: '#7a78a0', g: '#8a5a38', i: 1.95 } }),
  final: nightEnv({ hemi: { s: '#5470a0', g: '#34302c', i: 1.5 }, sun: { c: '#a4c0f0', i: 2.3, dir: [-0.4, 0.62, 0.6] } }),
};
export const HOUSES = [-84, -48, -30, -12, 7, 26, 45, 64, 102, 121];
export function town(v: TownV): World {
  const w = new World(44),
    b = w.b,
    r = rng(1986);
  w.name = 'town';
  w.env = ENV[v];
  const nt = v !== 'dusk',
    fest = v === 'fest',
    fin = v === 'final';
  const flat = (x: number, z: number) => smooth(-100, -92, z) * 0 + 1;
  void flat;
  w.phys.height = (x, z) => {
    let h = 0;
    h += smooth(-34, -62, z) * 2.2 * (1 - 0.0 * x);
    h += (fbm(x * 0.05, z * 0.05, 3) - 0.5) * 3 * smooth(-60, -80, z);
    h -= smooth(50, 60, z) * 1.9;
    h -= Math.max(0, z - 60) * 0.12;
    return h;
  };
  w.phys.bounds = [-104, -70, 134, 53.4];
  w.surf = (x, z) =>
    Math.abs(z - 40) < 3.6 || (Math.abs(z + 12) < 4.6 && x > -72 && x < 90) || Math.abs(x + 66) < 3.2 || Math.abs(x - 84) < 3.2
      ? 'road'
      : (z > -20.5 && z < -3.5) || Math.abs(z - 34.6) < 1.2 || Math.abs(z - 47.5) < 2
        ? 'tile'
        : z > 4.5 && z < 9.5
          ? 'gravel'
          : 'leaves';
  const lawn = mat('grass'),
    lit = mat('leaves'),
    grav = mat('dirt'),
    col = C('#fff'),
    con = mat('concrete');
  X.terrain(
    w,
    [-120, -84, 150, 66],
    3,
    (x, z) =>
      z > 52
        ? mat('pebbles')
        : z > 4.6 && z < 9.4
          ? grav
          : z > -22 && z < 5 && x < 92 && x > -58
            ? con
            : fbm(x * 0.09, z * 0.09 + 3, 3) > 0.56
              ? lit
              : lawn,
    (x, z) => col.setRGB(1, 1, 1).multiplyScalar(0.9 + 0.3 * noise2(x * 0.24, z * 0.24)),
    -0.02,
  );
  const A = mat('asphalt', { bump: 0.45 });
  const shoreR = [
      [-120, 40],
      [150, 40],
    ],
    mainR = [
      [-66, -12],
      [84, -12],
    ],
    third = [
      [-66, 40],
      [-66, -84],
    ],
    church = [
      [84, 40],
      [84, -84],
    ];
  X.strip(w, shoreR, 7, { m: A, y: 0.02 });
  X.strip(w, mainR, 9.2, { m: A, y: 0.028 });
  X.strip(w, third, 6.6, { m: A, y: 0.024 });
  X.strip(w, church, 6.6, { m: A, y: 0.024 });
  X.dashes(w, shoreR, {});
  X.dashes(w, mainR, {});
  X.dashes(
    w,
    [
      [-66, 34],
      [-66, -5],
    ],
    {},
  );
  X.dashes(
    w,
    [
      [84, 34],
      [84, -5],
    ],
    {},
  );
  // kerbs and pavements
  const pave = (x0: number, x1: number, z0: number, z1: number, y = 0.14) => {
    b.use(con, '#e4ded0');
    const n = Math.ceil((x1 - x0) / 15);
    for (let i = 0; i < n; i++) {
      const a = lerp(x0, x1, i / n),
        c = lerp(x0, x1, (i + 1) / n);
      b.box((a + c) / 2, -0.2, (z0 + z1) / 2, c - a, y + 0.2, z1 - z0);
    }
    w.phys.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, -1, y, 0, { nocam: true });
  };
  pave(-62, 80, -20.2, -16.8);
  pave(-62, 80, -7.2, -3.8);
  pave(-62, 80, 33.8, 35.6, 0.1);
  pave(-118, -70, 33.8, 35.6, 0.1);
  pave(88, 134, 33.8, 35.6, 0.1);
  pave(-118, 134, 45.6, 49.4, 0.1);
  // ---- Shoreline Road
  const cols = [
    ['#a9b8a8', '#efe8d6'],
    ['#c4b48c', '#efe8d6'],
    ['#d8d2c0', '#5a6a5c'],
    ['#8fa4ac', '#f0eadc'],
    ['#c89a78', '#f0e6d0'],
    ['#b8b8a4', '#efe8d6'],
    ['#9c8478', '#f0e6d0'],
    ['#cfc49a', '#e8e0cc'],
    ['#a8b4b8', '#efe8d6'],
    ['#c4a48c', '#efe8d6'],
  ];
  const P: any[] = [];
  w.obj.houses = P;
  HOUSES.forEach((x, i) => {
    const maki = x === -30;
    const h = X.house(w, x, 26, 0, {
      seed: i + 3,
      col: cols[i][0],
      trim: cols[i][1],
      fl: i % 4 === 1 ? 1 : 2,
      porch: i % 3 === 2 && !maki ? 'half' : 'full',
      w: i % 4 === 1 ? 10 : 9,
      axis: maki ? 'x' : undefined,
      num: String(114 + (i - 2) * 6),
      lit: fin ? 0.02 : nt ? 0.42 : 0.3,
      porchOn: maki && !fin ? true : nt && !fin && i % 2 === 0,
      tag: 'win',
      shut: i % 3 === 0 ? '#3c5048' : undefined,
      door: maki ? '#2f5a5a' : undefined,
      chim: maki || undefined,
    });
    P.push(h);
    w.mark('house' + i, h.step.x, h.step.z, PI, 0);
    X.mailbox(
      b,
      h.doorX + x + 1.6,
      0,
      33.4,
      PI,
      maki ? 'Maki' : ['Aho', 'Dunn', '', 'Whitlock', 'Peltier', 'Koski', 'Brandt', 'Laine', 'Ruiz', 'Hale'][i],
      i === 4,
    );
    X.strip(
      w,
      [
        [h.step.x, h.step.z - 0.6],
        [h.step.x, 33.8],
      ],
      1.3,
      { m: con, y: 0.05, crown: 0, col: '#d8d2c4' },
    );
    if (i % 2 === 0 && !maki) {
      X.strip(
        w,
        [
          [x + 6.6, 22],
          [x + 6.6, 36.8],
        ],
        2.9,
        { m: con, y: 0.045, crown: 0, col: '#cfc9ba' },
      );
      parkedCar(
        b,
        (['sedan', 'wagon', 'hatch', 'pickup'] as any)[(i / 2) % 4],
        ['#7a2f2a', '#8a7a4a', '#4a6a7a', '#c8bfa4'][(i / 2) % 4],
        x + 6.6,
        0.05,
        26.5,
        r() < 0.5 ? 0 : PI,
      );
    }
  });
  w.obj.maki = P[2];
  w.mark('maki', P[2].step.x, 34.6, PI, 0.1)
    .mark('makistep', P[2].step.x, P[2].step.z, PI, 0)
    .mark('ridestart', 128, 41.5, -PI / 2, 0)
    .mark('makiroad', -29, 38, -PI / 2, 0);
  // back yards: hedges, sheds, washing, one doghouse, gaps to slip through
  const fl = new Flora(w);
  for (const x of [-39, -21, -2.5, 16.5, 35.5, 54.5]) {
    if (x === -39) {
      fl.hedge(x, 11, x, 14.4);
      fl.hedge(x, 17.2, x, 22);
    } else if (x === -21)
      X.boards(
        w,
        [
          [x, 10],
          [x, 22],
        ],
        1.7,
      );
    else fl.hedge(x, 11, x, 22, 1.4);
  }
  X.boards(
    w,
    [
      [-56, 10],
      [-50.4, 10],
    ],
    1.75,
  );
  X.boards(
    w,
    [
      [-48.6, 10],
      [-33, 10],
    ],
    1.75,
  );
  X.boards(
    w,
    [
      [-31, 10],
      [34, 10],
    ],
    1.75,
    '#94846e',
  );
  X.picket(
    w,
    [
      [-57.6, 10],
      [-57.6, 30],
    ],
    { h: 1 },
  );
  w.mark('gateW', -49.5, 9.6, PI, 0)
    .mark('makiback', -30, 20.4, PI, 0)
    .mark('yardA', -36, 15.8, -PI / 2, 0)
    .mark('yardB', -48, 16, -PI / 2, 0)
    .mark('alley', -49.5, 7, -PI / 2, 0)
    .mark('alleyW', -60, 7, -PI / 2, 0);
  X.laundry(w, -46.4, 18.4, -41, 18.4, 3);
  X.shed(w, -53.4, 13.4, 0, { col: '#8a8f7a' });
  w.hide(-51.4, 12.0, PI / 2, true);
  X.shed(w, -24.4, 12.8, 0, { w: 2.6, col: '#a08a74' });
  X.leafpile(w, -35.2, 12.6, 1);
  X.leafpile(w, 10, 14, 0.9);
  w.hide(-36.2, 18.8, PI, true);
  X.laundry(w, 1, 16, 8, 16, 7);
  {
    b.use(mat('metal'), '#a83a2c');
    const sx = -33.4,
      sz = 17.6;
    for (const s of [0, 3]) {
      b.bar(sx + s, 0, sz - 0.8, sx + s, 2.2, sz, 0.035);
      b.bar(sx + s, 0, sz + 0.8, sx + s, 2.2, sz, 0.035);
    }
    b.bar(sx, 2.2, sz, sx + 3, 2.2, sz, 0.04);
    b.use(mat('metal'), '#777');
    for (const q of [0.8, 2.1]) {
      b.use(mat('metal'), '#888');
      b.bar(sx + q, 2.2, sz, sx + q, 0.5, sz + 0.12, 0.007, 4);
      b.bar(sx + q + 0.42, 2.2, sz, sx + q + 0.42, 0.5, sz + 0.12, 0.007, 4);
      b.use(mat('plank'), '#8a6a48');
      b.box(sx + q + 0.21, 0.47, sz + 0.12, 0.48, 0.03, 0.18);
    }
  }
  X.shed(w, -44, 20.4, 0.2, { w: 1.1, d: 1.0, h: 0.75, col: '#a86a44' });
  // ---- Main Street
  const lm = nt && !fin;
  const S = (x: number, side: 1 | -1, o: X.ShopO) =>
    X.shop(w, x, side > 0 ? -20.2 : -3.8, side > 0 ? 0 : PI, { lit: lm, seed: Math.abs(x) + 3, ...o });
  S(-54, 1, { name: 'Lund’s Drugs', w: 9, bg: '#2f5a4a', aw: ['#2f5a4a', '#e8e0cc'], neon: ['Rx', '#58e0a8'], goods: 'round' });
  S(-44.6, 1, { name: 'Kivela’s Hardware', w: 9, bg: '#8c2f24', brick: '#e8c8b0', goods: 'box', aw: null });
  S(-34.4, 1, {
    name: 'Blue Heron',
    sub: 'diner. pie all day',
    w: 11,
    bg: '#23405e',
    fg: '#f4e6c8',
    fl: 1,
    neon: ['Open', '#ff7a5c'],
    brick: '#b8c4c8',
    aw: ['#23405e', '#e8e0cc'],
  });
  S(-24.2, 1, { name: 'Peltier & Son', sub: 'watches. clocks. repairs', w: 8, bg: '#3c3a2c', brick: '#d8b090' });
  S(18, 1, { name: 'Marrow Current', sub: 'your daily since 1889', w: 9, bg: '#1c1f22', brick: '#c8b49c', font: F.cap });
  // The Vista
  {
    const x = -7;
    b.push().t(x, 0.14, -20.2);
    b.use(mat('brick'), '#d8a890');
    b.box(0, -0.3, -7, 22, 10, 12);
    b.solid(0, -1, -7, 22, 12, 12);
    for (const s of [1, -1]) {
      b.box(s * 7.6, -0.3, -0.5, 6.8, 10, 1);
    }
    b.box(0, 4.2, -0.5, 9, 5.5, 1);
    b.use(mat('stone'), '#c9bfa8');
    b.box(0, 9.7, -0.4, 22.4, 0.4, 1.4);
    b.use(mat(null, { rough: 0.5 }), '#6a241c');
    b.box(0, 3.1, 1.0, 9.4, 1.35, 2.4, { r: 0.05 });
    board(b, 0, 3.78, 2.23, 9.2, 1.18, 'Lantern Night', {
      sub: 'late show: The Tenant of Pier Nine',
      bg: '#f2ead2',
      fg: '#1c1712',
      font: F.ov,
      wt: 800,
      frame: null,
      lit: lm ? 1.35 : undefined,
    });
    b.use(glow('#ffd28a', lm ? 5 : 0.4));
    for (let i = 0; i < 24; i++) b.sphere(-4.6 + i * 0.4, 3.06, 2.2, 0.045, 0.045, 0.045, 6, 4);
    b.use(mat(null, { rough: 0.5 }), '#8c2f24');
    b.box(0, 4.6, 0.3, 1.5, 6.8, 0.7, { r: 0.08 });
    const nm = neon('V  I  S  T  A', '#ff9a4a', F.cap);
    const q = new Builder();
    q.M.copy(b.M);
    q.use(nm);
    for (const s of [1, -1]) {
      q.push()
        .t(s * 0.77, 8, 0.3)
        .ry((s * PI) / 2)
        .rz(-PI / 2);
      q.pic(0, 0, 0, 6, 0.8);
      q.pop();
    }
    q.push()
      .t(0, 8, 0.67)
      .rz(-PI / 2);
    q.pic(0, 0, 0, 6.2, 1.4);
    q.pop();
    const g = q.build(w.scene);
    const l = w.light(0, 5.4, 3.4, '#ff9a5a', 26, 15, { mesh: g.children as any, tag: 'shop' });
    l.on = lm;
    const l2 = w.light(0, 2.6, 1.6, '#ffd090', 26, 9, { tag: 'shop' });
    l2.on = lm;
    b.use(mat('tile'), '#c8b89a');
    b.box(0, 0, -0.9, 9, 0.02, 2);
    for (let i = 0; i < 4; i++) X.door_(b, -2.4 + i * 1.6, 0, -1.0, '#5a2a1c', { glass: true, lit: lm, w: 1.2, h: 2.3 });
    b.pop();
  }
  // Quarter Moon Arcade: you can go in
  arcade(w, 34, -20.2, lm);
  {
    const x = 56;
    b.push().t(x, 0.14, -21);
    b.use(mat('stone'), '#d8d2c0');
    b.box(0, -0.3, -6, 18, 8.4, 12);
    b.solid(0, -1, -6, 18, 10, 12);
    b.use(con, '#e8e2d4');
    for (let i = 0; i < 4; i++) b.box(0, 0, 1.6 - i * 0.35, 7 - i * 0.4, 0.17 * (i + 1), 0.4);
    for (const k of [-2.6, -0.9, 0.9, 2.6]) {
      b.cyl(k, 0.68, 0.45, 0.26, 0.22, 4.4, 16);
      b.box(k, 5.05, 0.45, 0.62, 0.16, 0.62);
    }
    b.box(0, 5.2, 0.35, 7, 0.75, 1.5);
    b.push().t(0, 5.95, 0);
    b.prism(
      [
        [-3.6, 0],
        [3.6, 0],
        [0, 1.35],
      ],
      -0.4,
      1.1,
    );
    b.pop();
    board(b, 0, 5.57, 1.12, 5.4, 0.5, 'Marrow Town Hall', { bg: '#d8d2c0', fg: '#3a3428', frame: null, font: F.cap });
    X.door_(b, 0, 0.68, 0.06, '#4a3222', { w: 1.7, h: 2.7, glass: true, lit: lm });
    for (const s of [1, -1])
      for (const q of [5.4, 7.6])
        for (const f of [1.4, 4.6])
          X.window_(b, w, s * q, f, 0.02, 1.2, 2, { trim: '#e8e2d4', lit: lm && q === 5.4 && f < 2 ? '#8a7a4a' : undefined, tag: 'shop' });
    b.pop();
    w.mark('hall', 56, -17, PI, 0.14);
  }
  S(-54, -1, { name: 'Superior Savings', w: 9, bg: '#3c4a54', brick: '#d8d0c0', wall: 'stone' });
  S(-44, -1, { name: 'Rose’s', sub: 'flowers & gifts', w: 7, bg: '#7a3a4a', aw: ['#7a3a4a', '#f0e6d8'], goods: 'pumpkin' });
  S(-35.4, -1, {
    name: 'Sound Barn',
    sub: 'records. tapes. hi-fi',
    w: 9,
    bg: '#d9782a',
    fg: '#1c1712',
    neon: ['Tapes', '#58c8ff'],
    brick: '#c8a890',
  });
  S(-26, -1, { name: 'Ideal Cleaners', w: 8, bg: '#4a7a7a', aw: ['#4a7a7a', '#efe8d6'] });
  S(-16, -1, { name: 'Marrow Lanes', sub: 'bowling', w: 11, bg: '#23405e', neon: ['Bowl', '#ffb03a'], brick: '#a8b0b4', fl: 1 });
  S(-5.4, -1, { name: 'Toivo’s', sub: 'barber', w: 7, bg: '#efe2c4', fg: '#8c2f24' });
  S(3.4, -1, { name: 'North Star Realty', w: 8.6, bg: '#1f3b38', brick: '#e8d0b8' });
  S(12.6, -1, { name: 'The Hobby Horse', sub: 'toys & models', w: 8.6, bg: '#8c2f24', aw: ['#e8b84a', '#8c2f24'] });
  S(22, -1, { name: 'Bay Bakery', w: 8.6, bg: '#c8a05a', fg: '#2a1c10', aw: ['#f0e6d0', '#c8a05a'], goods: 'round' });
  S(31.4, -1, { name: 'Dr. Aalto', sub: 'dentist', w: 8.6, bg: '#5a6a5c' });
  S(41, -1, { name: 'Lake Loan', w: 8.6, bg: '#4a3a2c', neon: ['Cash', '#ffd23a'] });
  S(50.6, -1, { name: 'Marrow Veterans’ Hall', w: 8.6, bg: '#23405a', fl: 1 });
  S(-0 + 45.4, 1, { name: 'Pine Star', sub: 'five & dime', w: 4.6, bg: '#2f5a5a', fl: 2 });
  for (let i = 0; i < 9; i++) {
    const x = -52 + i * 13.4;
    b.use(mat('metal'), ['#4a5a52', '#6a5a44', '#54605e'][i % 3]);
    b.box(x, 0, 6.2, 1.9, 1.15, 1.0, { solid: { nocam: true }, r: 0.02 });
    b.use(mat(null, { rough: 0.7 }), '#1c1f1e');
    b.box(x, 1.15, 6.2, 1.96, 0.06, 1.06);
    if (i < 2) w.hide(x + 1.7, 6.3, PI, true);
    if (i % 2)
      for (let k = 0; k < 3; k++) {
        b.use(mat('kraft'));
        b.box(x + 1.7 + k * 0.3, k === 2 ? 0.4 : 0, 6.1 + 0.2 * k, 0.5, 0.4, 0.5);
      }
  }
  w.hide(-55.8, 6.2, PI / 2, true);
  // lamps
  const lamps: LightDef[] = [];
  w.obj.lamps = lamps;
  const on = nt && !fin;
  for (let x = 126; x > -116; x -= 22)
    if (Math.abs(x + 66) > 5 && Math.abs(x - 84) > 5) lamps.push(X.streetLamp(w, x, 36, 0, { on, tag: 'street', y: 0 }));
  const ml: LightDef[] = [];
  w.obj.main = ml;
  for (let i = 0; i < 9; i++) {
    const x = -57 + i * 15.6;
    ml.push(X.streetLamp(w, x, i % 2 ? -7.6 : -16.4, i % 2 ? PI : 0, { on, tag: 'street', y: 0.1 }));
  }
  for (const [x, z, y] of [
    [-70.4, 12, PI / 2],
    [-61.6, -30, -PI / 2],
    [-70.4, -46, PI / 2],
  ])
    lamps.push(X.streetLamp(w, x, z, y, { on, tag: 'street' }));
  // moths follow whatever is really lit
  const mo = new Moths(Math.round(170 * Math.max(0.5, E.q.dens)), { path: 0.55, size: 0.055, glow: 0.7, c: '#ffe2b0' } as any) as any;
  w.scene.add(mo.mesh);
  w.obj.moths = mo;
  let last = '';
  w.ups.push((_dt) => {
    const L = w.lights
      .filter((l) => l.moths && l.on && l.v > 0.2)
      .map((l) => ({ l, d: l.p.distanceTo(E.player.focus()) }))
      .sort((a, c) => a.d - c.d)
      .slice(0, 9)
      .map((q) => q.l);
    const k = L.map((l) => l.ph.toFixed(2)).join();
    if (k !== last) {
      last = k;
      mo.mesh.visible = L.length > 0;
      if (L.length)
        mo.centres(
          L.map((l) => (l.halo ? l.halo.position : l.p)),
          Math.ceil(170 / L.length),
        );
    }
  });
  // lakefront: railing, benches, bandstand, pier
  b.use(mat('metal', { rough: 0.7 }), '#3c4a46');
  for (let x = -118; x < 134; x += 2.4) {
    b.cyl(x, 0.1, 49.8, 0.035, 0.03, 1, 7);
    if (Math.abs(x - 12) > 2.4) for (const y of [0.55, 1.05]) b.bar(x, y, 49.8, x + 2.4, y, 49.8, 0.018, 5);
  }
  w.phys.box(-52, 49.8, 126, 0.2, -1, 1.2, 0, { nocam: true });
  w.phys.box(74, 49.8, 121, 0.2, -1, 1.2, 0, { nocam: true });
  X.dock(w, 12, 49.6, 0, 26, 2.6, 0.12);
  w.phys.box(12, 77, 4, 1.2, -4, 3);
  w.mark('pier', 12, 73, 0, 0.12).mark('pierfoot', 12, 47, 0, 0.1);
  X.bench(b, 11.2, 0.12, 66, PI / 2);
  w.phys.bounds[3] = 76.5;
  w.phys.box(-52, 66, 124.6, 30, -9, 4, 0, { nocam: true });
  w.phys.box(75, 66, 122.6, 30, -9, 4, 0, { nocam: true });
  for (const x of [-100, -78, -52, -20, 30, 52, 74, 108]) X.bench(b, x, 0.1, 48.4, 0);
  X.booth(w, 60, 44.9, PI, nt && !fin);
  X.hydrant(b, -56, 0.1, 35.3);
  X.hydrant(b, 20, 0.14, -16.9);
  for (const x of [-50, -10, 26, 48]) {
    X.bin(b, x, 0.14, -17.4);
    X.bench(b, x + 3, 0.14, -18.6, 0);
  }
  const pls: THREE.Vector3[][] = [];
  for (let x = 132; x > -118; x -= 34) pls.push(X.pole(w, x, 32.8, PI / 2, 8.4));
  for (let i = 0; i < pls.length - 1; i++) X.wires(w, pls[i], pls[i + 1], 1.1);
  parkedCar(b, 'sedan', '#6a7a4a', -48, 0.03, -9, PI / 2);
  parkedCar(b, 'wagon', '#8a4a34', 4, 0.03, -15.2, -PI / 2);
  parkedCar(b, 'pickup', '#4a6a7a', 24, 0.03, -9, PI / 2);
  if (!fest) {
    parkedCar(b, 'hatch', '#d9a53a', -16, 0.03, -9, PI / 2);
    parkedCar(b, 'cruiser', '#23405a', 47, 0.03, -15.3, -PI / 2);
    parkedCar(b, 'sedan', '#7a2f2a', -26, 0.03, -15.2, -PI / 2);
  }
  parkedCar(b, 'sedan', '#c8bfa4', 40, 0.03, 42.6, -PI / 2);
  parkedCar(b, 'van', '#8a9a94', -96, 0.03, 42.6, -PI / 2);
  // the station on its hill
  {
    const sy = w.phys.height(-84, -48);
    b.push()
      .t(-84, sy, -48)
      .ry(PI / 2);
    b.use(mat('brick'), '#e0c8b0');
    b.box(0, -1, 0, 13, 4.6, 9);
    b.solid(0, -1, 0, 13, 6, 9);
    b.use(con, '#d8d0bc');
    b.box(0, 3.6, 0, 13.6, 0.3, 9.6);
    board(b, 0, 4.55, 4.4, 5.2, 1.3, 'WMRW', { bg: '#1c2f3c', fg: '#ffb454', sub: '1310 on your dial', lit: nt ? 1.4 : 0.8 });
    X.door_(b, -2.4, 0, 4.55, '#8c2f24', { glass: true, lit: true });
    for (const q of [1, 4]) X.window_(b, w, q, 1, 4.53, 1.8, 1.4, { lit: '#a8573a', trim: '#e8e0cc', tag: 'win' });
    X.door_(b, 3.6, 0, -4.55 - 0.02, '#4a5a52', { trim: '#c8c0ac' });
    b.pop();
    w.mark('stationback', -90.2, -44.4, PI / 2).mark('station', -77, -46, -PI / 2);
    X.strip(
      w,
      [
        [-66, -42],
        [-79, -42],
      ],
      10,
      { m: A, y: 0.03, crown: 0 },
    );
    tower(w, -100, -58, 34);
    const bd = w.light(-90.2, 2.5, -44.4, '#ffcf8a', 13, 8, { tag: 'win', moths: true });
    void bd;
  }
  if (fest) festival(w, fl);
  // trees
  const tr: [number, number, string][] = [];
  for (const x of [-57, -39.6, -21.2, -2.4, 16.6, 35.4, 54.4, 92.4, 111.4]) tr.push([x, 31.4 + r.r(-0.5, 0.5), 'm']);
  for (let x = -110; x < 132; x += 17) if (Math.abs(x - 12) > 7) tr.push([x + r.r(-3, 3), 51.4, r() < 0.5 ? 'b' : 'm']);
  for (const [x, z] of [
    [-43, 13],
    [-28, 14.6],
    [-9, 13.4],
    [3, 20],
    [21, 13],
    [31, 19],
    [58, 14],
    [70, 18],
    [70, 6],
    [64, -2],
  ])
    tr.push([x, z, 'm']);
  for (let i = 0; i < 90; i++) {
    const x = r.r(-118, 148),
      z = r.r(-82, -36);
    if (Math.abs(x + 66) < 6 || Math.abs(x - 84) < 6 || (x < -70 && x > -98 && z > -58 && z < -36) || Math.hypot(x + 100, z + 58) < 7) continue;
    tr.push([x, z, r() < 0.5 ? 'p' : r() < 0.5 ? 'b' : 'm']);
  }
  for (let i = 0; i < 26; i++) {
    const x = r() < 0.5 ? r.r(-118, -70) : r.r(90, 148),
      z = r.r(-30, 20);
    tr.push([x, z, r() < 0.4 ? 'p' : 'm']);
  }
  let sd = 0;
  for (const [x, z, k] of tr) {
    sd++;
    if (k === 'm') fl.maple(x, z, { h: r.r(6.5, 9.5), seed: sd });
    else if (k === 'b') fl.birch(x, z, { h: r.r(7, 10), seed: sd });
    else fl.pine(x, z, { h: r.r(9, 16), seed: sd });
  }
  HOUSES.forEach((x) => {
    for (const k of [-3.6, 3.8]) fl.bush(x + k, 32.9 - 0.4, { r: 0.55, seed: x + k });
  });
  fl.grass(
    [-116, 10, 134, 33.4],
    3600,
    (x, z) => HOUSES.some((q) => Math.abs(x - q) < 5.2 && z > 21 && z < 33) || Math.abs(x + 66) < 4 || Math.abs(x - 84) < 4,
  );
  fl.grass([-116, 50, 134, 53], 900, () => false);
  fl.grass([-116, -80, 140, -36], 2200, (x) => Math.abs(x + 66) < 4 || Math.abs(x - 84) < 4);
  fl.litter(
    [-110, -20, 130, 49],
    3600,
    () => false,
    tr.filter((t) => t[2] === 'm' && t[1] > -10).map((t) => [t[0], t[1]]),
  );
  fl.done();
  // lake and far hills
  const lk = lake(
    900,
    420,
    v === 'dusk'
      ? { deep: '#2c3a54', sky: '#a8708a', low: '#ff9a68', glit: '#ffc08a', chop: 0.7 }
      : { deep: '#0a1424', sky: '#1c2840', low: '#3a3a50', glit: '#a8b8e0', chop: 0.7 },
  ) as any;
  lk.position.set(20, -1.15, 264);
  lk.fit?.(20, -1.15, 264, w.phys.height);
  w.scene.add(lk);
  X.hills(w, 330, 30, v === 'dusk' ? '#5a4a6a' : '#141c30', -1.5, 1.5, -2, 3);
  X.hills(w, 230, 26, v === 'dusk' ? '#4a4258' : '#10182a', 1.7, 4.6, -1, 9);
  w.scene.add(mist(18, [-100, 52, 130, 80], 0.4, 18, v === 'dusk' ? '#c08a94' : '#5a6a90', 0.1, 6));
  {
    const lf = motes(120, [26, 9, 26], {
      c: '#d98a3a',
      size: 0.09,
      vel: [0.7, -0.55, 0.25],
      swirl: 0.8,
      kind: 'leaf',
      op: nt ? 0.45 : 1,
    } as any) as any;
    w.scene.add(lf);
    w.ups.push(() => lf.follow?.(E.cam));
  }
  b.push()
    .t(126, 0, 31.6)
    .ry(PI / 2 - 0.2);
  for (const s of [1, -1]) {
    b.use(mat('stone'));
    b.box(s * 1.7, -0.2, 0, 0.5, 2.6, 0.5);
  }
  board(b, 0, 1.6, 0.05, 2.9, 1.25, 'Marrow', { sub: 'pop. 2,913', bg: '#1f3b38' });
  b.pop();
  void road;
  void poster;
  void missing;
  void paint;
  void fit;
  void age;
  void halo;
  void pool;
  void TAU;
  w.build();
  return w;
}
export function tower(w: World, x: number, z: number, H: number) {
  const b = w.b,
    y = w.phys.height(x, z);
  b.use(mat('metal'), '#b84a34');
  const q = (t: number, k: number): number[] => {
    const a = (k / 3) * TAU,
      R = lerp(0.9, 0.35, t);
    return [x + Math.sin(a) * R, y + t * H, z + Math.cos(a) * R];
  };
  for (let i = 0; i < 17; i++) {
    b.col(Math.floor(i / 3) % 2 ? '#d8d2c4' : '#b84a34');
    for (let k = 0; k < 3; k++) {
      const a = q(i / 17, k),
        c = q((i + 1) / 17, k),
        d = q((i + 1) / 17, k + 1);
      b.bar(a[0], a[1], a[2], c[0], c[1], c[2], 0.035, 5);
      b.bar(a[0], a[1], a[2], d[0], d[1], d[2], 0.018, 4);
      b.bar(c[0], c[1], c[2], d[0], d[1], d[2], 0.018, 4);
    }
  }
  w.phys.cyl(x, z, 1, y - 1, y + 5);
  for (const t of [0.5, 1]) {
    const h = halo('#ff3a24', 4, 0.9),
      m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), glow('#ff4a30', 6));
    h.position.set(x, y + H * t, z);
    m.position.copy(h.position);
    w.scene.add(h, m);
    const l = w.light(0, 0, 0, '#ff4a30', 0, 1, { mesh: m, halo: h, fl: 'pulse', noPool: true, tag: 'tower' });
    l.p.copy(h.position);
  }
}
/** the arcade, open at the front, with cabinets that can be switched on one by one */
function arcade(w: World, x: number, z: number, lit: boolean) {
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
/** strings of paper lanterns, stalls, a stage */
function festival(w: World, fl: Flora) {
  const b = w.b,
    r = rng(35);
  const lg = new THREE.LatheGeometry(
      [
        [0.05, -0.2],
        [0.09, -0.19],
        [0.135, -0.155],
        [0.17, -0.1],
        [0.186, -0.05],
        [0.19, 0],
        [0.186, 0.05],
        [0.17, 0.1],
        [0.135, 0.155],
        [0.09, 0.19],
        [0.05, 0.2],
      ].map((p) => new THREE.Vector2(p[0], p[1])),
      20,
    ),
    n = 210;
  const im = new THREE.InstancedMesh(lg, glow('#fff', 1.7, { map: lantern() }), n),
    o = new THREE.Object3D(),
    c = new THREE.Color();
  let k = 0;
  w.obj.lanterns = im;
  w.obj.lanternPos = [] as THREE.Vector3[];
  b.use(mat(null, { rough: 0.8, key: 'wire' }), '#1c1712');
  for (let i = 0; i < 21; i++) {
    const x = -58 + i * 5.4,
      p: number[][] = [];
    for (let j = 0; j <= 11; j++) {
      const t = j / 11,
        z = lerp(-20, -4, t),
        y = 5.1 - 1.15 * 4 * t * (1 - t) + 0.2 * Math.sin(i * 2.1);
      p.push([x + 0.6 * Math.sin(i), y, z]);
      if (j > 0 && j < 11 && k < n) {
        o.position.set(x + 0.6 * Math.sin(i), y - 0.27, z);
        o.rotation.y = r() * 6;
        o.scale.setScalar(r.r(0.8, 1.15));
        o.updateMatrix();
        im.setMatrixAt(k, o.matrix);
        im.setColorAt(k, c.set(r.pick(['#ffffff', '#ffd8a8', '#ffc0a0', '#fff0c8'])));
        w.obj.lanternPos.push(o.position.clone());
        k++;
      }
    }
    b.tube(p, 0.009, 3, false);
    if (i % 2 === 0) {
      const l = w.light(x, 3.4, -12 + (i % 4 ? 2.6 : -2.6), '#ffb060', 46, 14, { tag: 'lantern', fl: 'fire', pri: 0.9 });
      void l;
    }
  }
  im.count = k;
  im.instanceMatrix.needsUpdate = true;
  w.scene.add(im);
  w.obj.lanternL = w.lights.filter((l) => l.tag === 'lantern');
  const stall = (x: number, z: number, yaw: number, nm: string, c1: string, c2: string) => {
    b.push().t(x, 0.03, z).ry(yaw);
    b.use(mat('wood'), '#8a6a4a');
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * 1.35, 0, sz * 0.75, 0.07, 2.3 + (sz > 0 ? 0 : 0.35), 0.07);
    b.use(mat('plank'), '#a8845c');
    b.box(0, 0.88, 0.62, 2.7, 0.05, 0.6);
    b.use(mat('fabric', { side: THREE.DoubleSide, rough: 0.95 }), c1);
    b.box(0, 0.05, 0.85, 2.7, 0.8, 0.02);
    for (let i = 0; i < 8; i++) {
      b.col(i % 2 ? c1 : c2);
      const a = -1.45 + i * 0.3625;
      b.quad([a, 2.25, 1.05], [a + 0.3625, 2.25, 1.05], [a + 0.3625, 2.72, -0.8], [a, 2.72, -0.8]);
      b.quad([a, 2.05, 1.06], [a + 0.3625, 2.05, 1.06], [a + 0.3625, 2.25, 1.05], [a, 2.25, 1.05]);
    }
    board(b, 0, 2.55, 1.08, 1.9, 0.36, nm, { bg: '#efe2c4', fg: '#2a2217', font: F.mk, frame: null });
    for (let i = 0; i < 7; i++) {
      b.use(mat(null, { rough: 0.6 }), r.pick(['#d9782a', '#a83a2c', '#e8d8b0', '#4a6a5a']));
      const X0 = -1.1 + i * 0.36;
      if (i % 3 === 0) X.pumpkin(b, X0, 0.93, 0.6, 0.11);
      else b.cyl(X0, 0.93, 0.6, 0.06, 0.05, 0.14, 10);
    }
    b.solid(0, 0, 0.2, 2.8, 1.4, 1.4, { nocam: true });
    w.light(0, 2, 0.4, '#ffb868', 13, 6, { tag: 'lantern', fl: 'fire' });
    b.pop();
  };
  stall(-42, -14.9, 0.05, 'Hot cider', '#8c2f24', '#efe2c4');
  stall(-30, -9.0, PI - 0.05, 'Pasties', '#2f5a5a', '#efe2c4');
  stall(-14, -15, 0, 'Ring toss', '#d9a03a', '#efe2c4');
  stall(2, -9.0, PI, 'Donuts', '#7a3a4a', '#efe2c4');
  stall(16, -15, 0.04, 'Paper lanterns', '#c8502f', '#efe2c4');
  b.push()
    .t(68, 0.03, -12)
    .ry(-PI / 2);
  b.use(mat('plank'), '#8a7a62');
  b.box(0, 0, 0, 7, 0.8, 4.4, { solid: true });
  b.use(mat('curtain'), '#7a2a24');
  b.box(0, 0.8, -2.1, 7, 3.2, 0.08);
  board(b, 0, 4.35, -1.9, 6.6, 0.8, '35 Years of Marrow', { bg: '#efe2c4', fg: '#8c2f24' });
  b.pop();
  w.light(66, 3.6, -12, '#ffd090', 32, 12, { tag: 'lantern' });
  void fl;
  w.mark('remote', -50, -12.6, PI / 2, 0.03)
    .mark('stage', 60, -12, PI / 2, 0.03)
    .mark('westend', -61, -12, PI / 2, 0.03);
}
