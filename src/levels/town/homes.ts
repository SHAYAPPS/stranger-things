// Shoreline Road: ten houses, ten families. You can tell who lives where from the yard.
// Behind them the gardens and the alley, where `three-gardens` is played: fences, gaps, hiding places and marks stay where they are.
import { timber } from '../../kit/shade';
import * as THREE from 'three';
import { mat } from '../../gfx/materials';
import * as X from '../../kit/ext';
import { cut, fit, F, stick } from '../../kit/signs';
import { bicycle, crate, ladder, part, price, shade, small } from '../../kit/street';
import type { CarKind } from '../../kit/cars';
import { car } from './street';
import { loon } from '../../kit/landmarks';
import { BACK, FAMILY, HOUSES, number, type Town } from './plan';
import { PI, rng, TAU } from '../../core/util';
import type { LightDef } from '../../core/world';
import type { Extra } from './lamps';
const COLS: [wall: string, trim: string][] = [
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
/** who has put the porch light on tonight. The Makis' has burned day and night for two years; Mr. Brandt's never does */
const PORCH = [1, 0, 1, 1, 1, 1, 0, 1, 1, 1];
const paint = () => mat(null, { rough: 0.62, key: 'wpaint' });
const iron = () => mat('metal', { rough: 0.7 });
export function homes(T: Town) {
  const { w, b, sun, fin, v } = T,
    con = mat('concrete'),
    P: any[] = [];
  w.obj.houses = P;
  HOUSES.forEach((x, i) => {
    const maki = i === 2,
      z = 26 + BACK[i],
      wide = i % 4 === 1 ? 10 : 9;
    const h = X.house(w, x, z, 0, {
      seed: i + 3,
      col: COLS[i][0],
      trim: COLS[i][1],
      fl: i % 4 === 1 ? 1 : 2,
      porch: i % 3 === 2 && !maki ? 'half' : 'full',
      w: wide,
      axis: maki ? 'x' : undefined,
      num: number(i),
      /* Mr. Brandt reads the meters. He knows what a lamp costs */
      lit: i === 6 ? (fin ? 1 : 0) : sun ? 0 : fin ? 0.62 : v === 'dusk' ? 0.32 : v === 'fest' ? 0.24 : v === 'late' ? 0.2 : 0.42,
      asleep: fin,
      rooms: fin,
      porchOn: !fin && (maki || (T.on && !!PORCH[i])),
      tag: 'win',
      shut: i % 3 === 0 ? '#3c5048' : undefined,
      door: maki ? '#2f5a5a' : undefined,
      chim: maki || i === 0 || undefined,
      pumpkin: i === 6 ? false : undefined,
    });
    P.push(h);
    /* the Aho sisters, each at her own window. They have not agreed on anything since 1951 but this */
    if (i === 0 && sun) for (const k of [1, -1]) (w.obj.curtains ||= []).push({ p: new THREE.Vector3(x + k * 3.15, 4.85, z + 4.015), yaw: 0, W: 1, H: 1.4 }); // prettier-ignore
    w.mark('house' + i, h.step.x, h.step.z, PI, 0);
    w.obj['porch' + i] = h.light;
    X.strip(
      w,
      [
        [h.step.x, h.step.z - 0.6],
        [h.step.x, 33.8],
      ],
      1.3,
      { m: con, y: 0.05, crown: 0, col: '#d8d2c4' },
    );
    T.keep.push([x - wide / 2 - 1, z - 5, x + wide / 2 + 1, 33.8]);
    b.push().t(x, 0, z);
    const lamps = YARD[i](T, { x, z, dx: h.doorX, W: wide }) || [];
    b.pop();
    T.L.house(i, h.light, [...h.wins, ...lamps], i === 6 ? 0.16 : 0.5);
    X.mailbox(b, h.doorX + x + 1.6, 0, 33.4, PI, i === 1 ? 'Halvorsen' : FAMILY[i][0].toUpperCase() + FAMILY[i].slice(1), i === 4);
    if (i === 1) {
      /* until May. The tape has been up since March */
      const c = cut('dunn', 120, 50, (g, a, e) => {
        g.fillStyle = '#e6dcbc';
        g.beginPath();
        g.moveTo(3, 6);
        g.lineTo(a - 5, 2);
        g.lineTo(a - 2, e - 7);
        g.lineTo(6, e - 2);
        g.fill();
        g.fillStyle = '#23304a';
        fit(g, 'Dunn', a / 2, e / 2 + 2, a * 0.8, 42, F.mk);
      });
      small(b, () => {
        for (const s of [1, -1]) {
          b.push()
            .t(h.doorX + x + 1.6, 1.12, 33.4)
            .ry((s * PI) / 2);
          stick(b, c, 0.03, 0.02, 0.121, 0.26, 0.11);
          b.pop();
        }
      });
    }
  });
  w.obj.maki = P[2];
  w.mark('maki', P[2].step.x, 34.6, PI, 0.1)
    .mark('makistep', P[2].step.x, P[2].step.z, PI, 0)
    .mark('ridestart', 128, 41.5, -PI / 2, 0)
    .mark('makiroad', -29, 38, -PI / 2, 0);
  yards(T);
}
interface Lot {
  x: number;
  z: number;
  /** the middle of the front door */
  dx: number;
  W: number;
}
/** a drive on the east side of a house, with or without something on it */
const drive = (T: Town, L: Lot, kind?: CarKind, col = '#8a7a4a', number = '', out = false) => {
  const { w, b } = T,
    x = L.W / 2 + 2.3;
  b.pop();
  X.strip(
    w,
    [
      [L.x + x, L.z - 4],
      [L.x + x, 36.8],
    ],
    2.9,
    { m: mat('concrete'), y: 0.045, crown: 0, col: '#cfc9ba' },
  );
  if (kind) car(b, kind, col, L.x + x, 0.05, L.z + 0.6, out ? 0 : PI, number);
  T.keep.push([L.x + x - 1.7, L.z - 5, L.x + x + 1.7, 33.6]);
  b.push().t(L.x, 0, L.z);
};
/** a kitchen chair, a rocker, something to sit on that has been outside for years */
const rocker = (T: Town, x: number, y: number, z: number, yaw: number, col: string) => {
  const { b } = T;
  b.push().t(x, y, z).ry(yaw);
  b.use(timber(), col);
  b.box(0, 0.4, 0, 0.5, 0.04, 0.46);
  for (const s of [1, -1]) {
    b.box(s * 0.23, 0.06, 0.18, 0.04, 0.62, 0.04);
    b.box(s * 0.23, 0.06, -0.2, 0.04, 1.02, 0.04);
    b.box(s * 0.25, 0.64, 0, 0.06, 0.03, 0.46);
    b.tube(
      [-0.42, -0.2, 0.02, 0.24, 0.44].map((k) => [s * 0.23, 0.02 + k * k * 0.32, k]),
      0.022,
      4,
    );
  }
  for (let i = 0; i < 5; i++) b.box(-0.17 + i * 0.085, 0.44, -0.2, 0.05, 0.6, 0.02);
  b.pop();
};
/** a lamp on a little post, for a garden path. Returns its light */
const pathLamp = (T: Town, x: number, z: number, h = 0.7, big = false): LightDef => {
  const { w, b, G } = T;
  b.use(iron(), '#3a403c');
  b.cyl(x, 0, z, 0.03, 0.025, h, 6);
  b.use(paint(), '#d8d4c4');
  b.cyl(x, h + 0.14, z, big ? 0.17 : 0.1, 0.02, big ? 0.12 : 0.07, 8);
  const p = b.world(x, h + 0.08, z),
    l = w.light(x, h + 0.08, z, '#ffc478', big ? 9 : 5, big ? 7 : 3.4, { tag: 'win', noPool: !big, moths: big });
  l.on = false;
  G.bulbs.set(l, p);
  G.panel(l, b, '#ffc478', 5, (q) => q.cyl(x, h, z, 0.045, 0.045, 0.13, 7), { off: 0.12 });
  G.halo(l, p, big ? 1.4 : 0.8, '#ffb566', 0.7);
  G.pool(l, [x, 0.06, z], big ? 3.4 : 1.5, '#ffac55', 0.24);
  return l;
};
/** one yard for each family, in the order of the houses. You stand in the middle of the house, looking at the road; the porch ends at z 6 */
const YARD: ((T: Town, L: Lot) => LightDef[] | void)[] = [
  /* Helmi and Lempi Aho: two chairs that look away from each other, two mats, a sauna that has been smoking since Friday, and wood for three winters */
  (T, L) => {
    const { w, b } = T,
      s = Math.sign(L.dx) || 1;
    rocker(T, -s * 1.2, 0.55, 5.1, -s * 0.9, '#8c2f24');
    rocker(T, -s * 3.4, 0.55, 5.1, s * 2.3, '#2f5a7a');
    small(b, () => {
      b.use(paint(), '#8c2f24').box(L.dx - 0.34, 0.55, 4.6, 0.58, 0.015, 0.42);
      b.col('#2f5a7a').box(L.dx + 0.34, 0.55, 4.6, 0.58, 0.015, 0.42);
    });
    /* the sauna: logs, a tin chimney, a bucket at the door */
    b.push().t(-10.6, 0, -1.4).ry(0.5);
    b.use(mat('bark'), '#a08a6c');
    for (let i = 0; i < 9; i++) {
      const y = 0.12 + i * 0.235;
      for (const q of [1, -1]) {
        b.push()
          .t(q * 1.42, y, 0)
          .rx(PI / 2);
        b.cyl(0, -1.95, 0, 0.12, 0.12, 3.9, 7);
        b.pop();
        b.push()
          .t(0, y + 0.1, q * 1.72)
          .rz(PI / 2);
        b.cyl(0, -1.65, 0, 0.12, 0.12, 3.3, 7);
        b.pop();
      }
    }
    b.use(mat('plank'), '#4a3a2c').box(0, 0.1, 0, 2.7, 2.1, 3.3);
    b.use(mat('shingle'), '#4a4a42');
    for (const q of [1, -1]) {
      b.push()
        .t(q * 0.95, 2.62, 0)
        .rz(-q * 0.62);
      b.box(0, 0, 0, 2.35, 0.09, 4.5);
      b.pop();
    }
    b.use(mat('plank'), '#8a6a48');
    b.prism([[-1.55, 2.12], [1.55, 2.12], [0, 3.2]], -1.8, 1.8); // prettier-ignore
    b.box(0, 0.1, 1.86, 0.85, 1.75, 0.07, { rot: true });
    b.use(iron(), '#55585a').cyl(0.7, 2.6, -0.9, 0.11, 0.11, 1.5, 8);
    b.cyl(0.7, 4.1, -0.9, 0.2, 0.04, 0.12, 8);
    b.use(timber(), '#a88a5c').cyl(0.95, 0, 2.2, 0.17, 0.2, 0.3, 9);
    b.solid(0, 0, 0, 3.4, 3, 4);
    w.obj.sauna = b.world(0.7, 4.3, -0.9);
    {
      const d = b.world(0, 0, 2.9);
      w.mark('sauna', d.x, d.z, PI + 0.5, 0);
    }
    b.pop();
    T.keep.push([L.x - 14, L.z - 5, L.x - 7, L.z + 2]);
    woodpile(T, -6.6, 2.4, PI / 2, 4.6, 1.5);
    woodpile(T, -7.6, 2.4, PI / 2, 4.6, 1.3);
  },
  /* the Dunns, in the Halvorsens' house: what their children left out, and what the Halvorsens did */
  (T, L) => {
    const { w, b } = T,
      s = -Math.sign(L.dx) || 1;
    /* Duane. He is not always here (`w.obj.duane.visible`), and he never looks at whoever looks at him: he looks at the lamp that has no moths */
    const q = b.world(L.dx + s * 3.0, 0, 6.7),
      ex = w.obj.extraLamp as Extra | null;
    w.obj.duane = part(w, L.dx + s * 3.0, 0, 6.7, ex ? Math.atan2(ex.p.x - q.x, ex.p.z - q.z) : s * 0.5, (c) => loon(c, 0, 0, 0));
    w.mark('duane', q.x, q.z + 0.9, PI, 0);
    /* a paddling pool, full of maple leaves */
    b.push().t(-6.6, 0, 4.6);
    b.use(paint(), '#6a9ab0');
    b.lathe(0, 0, 0, [[0.72, 0], [0.8, 0.04], [0.8, 0.26], [0.86, 0.28], [0.86, 0.24], [0.77, 0.22], [0.75, 0.08], [0.001, 0.07]], 16); // prettier-ignore
    b.pop();
    b.pop();
    X.leafpile(w, L.x - 6.6, L.z + 4.6, 0.5);
    b.push().t(L.x, 0, L.z);
    /* a tricycle on its side */
    b.push().t(-8.2, 0.03, 5.6).ry(1.1).rz(1.2);
    b.use(paint(), '#c8342c');
    b.bar(0, 0.22, -0.2, 0, 0.42, 0.3, 0.02, 5);
    b.bar(0, 0.16, 0.36, 0, 0.62, 0.26, 0.018, 5);
    b.bar(-0.2, 0.62, 0.24, 0.2, 0.62, 0.24, 0.016, 5);
    b.box(0, 0.3, -0.12, 0.2, 0.05, 0.22, { r: 0.02 });
    b.col('#23282a');
    for (const [q, z, r] of [
      [0, 0.38, 0.17],
      [0.2, -0.22, 0.12],
      [-0.2, -0.22, 0.12],
    ]) {
      b.push()
        .t(q, r, z)
        .rz(PI / 2);
      b.cyl(0, -0.02, 0, r, r, 0.04, 12);
      b.pop();
    }
    b.pop();
    small(b, () => {
      b.use(paint(), '#e8c24a').sphere(7.0, 0.11, 6.2, 0.11, 0.11, 0.11, 10, 7);
      b.col('#3f7a8a').box(-5.6, 0.02, 6.0, 0.3, 0.12, 0.16, { r: 0.03 });
    });
    chairs(T, 3.4, 0.55, 5.2);
  },
  /* the Makis: a ramp made of a door, the good hockey stick, a dark place on the drive where the truck stands */
  (T, L) => {
    const { b } = T;
    b.push().t(-6.4, 0, 6.3).ry(0.25);
    b.use(timber(), '#a88a62');
    b.push().t(0, 0.17, 0).rx(0.2);
    b.box(0, 0, 0, 0.8, 0.035, 1.5);
    b.pop();
    b.use(mat('brick')).box(0, 0, 0.62, 0.5, 0.26, 0.2);
    b.pop();
    b.use(timber(), '#c8a468');
    b.bar(L.dx + 1.9, 0.58, 5.6, L.dx + 2.2, 1.9, 4.12, 0.018, 5);
    small(b, () => {
      /* wading boots, small ones, side by side on the top step, since Monday week */
      b.use(paint(), '#c8a028');
      for (const k of [0, 0.15]) {
        b.cyl(L.dx - 1.05 + k, 0.55, 5.5, 0.052, 0.058, 0.24, 8);
        b.box(L.dx - 1.05 + k, 0.55, 5.58, 0.095, 0.08, 0.2, { r: 0.03 });
      }
      b.use(mat(null, { rough: 0.24, decal: true, key: 'oil' }), '#1c1a17');
      for (const [x, z, r] of [
        [7.0, 8.2, 0.5],
        [6.4, 7.6, 0.3],
        [7.3, 9.2, 0.22],
      ]) {
        const n = 11,
          y = 0.062;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU,
            c = ((i + 1) / n) * TAU,
            k = (t: number) => r * (0.8 + 0.25 * Math.sin(t * 3 + x));
          b.quad([x, y, z], [x, y, z], [x + Math.cos(c) * k(c), y, z + Math.sin(c) * k(c)], [x + Math.cos(a) * k(a), y, z + Math.sin(a) * k(a)]);
        }
      }
    });
    drive(T, L);
  },
  /* the Whitlocks, from Detroit, fourteen months ago: boxes, and an antenna no shop ever sold */
  (T, L) => {
    const { w, b } = T,
      s = -Math.sign(L.dx) || 1,
      q = [
        ['Books', 0, 0, 0],
        ['More books', 0.62, 0, 0.1],
        ['Dez. Do not stack', 0.1, 0.42, 0],
        ['Kitchen?', 0.72, 0.42, 0.06],
        ['Books', 0.34, 0.84, 0],
      ] as [string, number, number, number][];
    b.push().t(s * 2.6, 0.55, 4.7);
    for (const [t, x, y, r] of q) {
      b.push().t(x, y, 0).ry(r);
      b.use(mat('kraft'), '#d8b88c').box(0, 0, 0, 0.56, 0.41, 0.44);
      small(b, () =>
        stick(
          b,
          cut('box' + t, 180, 60, (g, a, h) => {
            g.fillStyle = '#23262c';
            fit(g, t, a / 2, h / 2, a * 0.94, 42, F.mk);
          }),
          0,
          0.22,
          0.223,
          0.44,
          0.146,
        ),
      );
      b.pop();
    }
    b.pop();
    /* umbrella ribs, a coat hanger, a pie tin: it gets Milwaukee when it rains */
    b.use(iron(), '#8a9090');
    b.cyl(-5.5, 0, -1.6, 0.035, 0.03, 9.6, 6);
    for (const y of [3.2, 6.2]) b.bar(-5.5, y, -1.6, -4.5, y, -1.6, 0.02, 4);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      b.tube([[-5.5, 9.5, -1.6], [-5.5 + Math.cos(a) * 0.5, 9.7, -1.6 + Math.sin(a) * 0.5], [-5.5 + Math.cos(a) * 1.0, 9.3, -1.6 + Math.sin(a) * 1.0]], 0.01, 4); // prettier-ignore
    }
    for (let i = 0; i < 6; i++) b.bar(-5.5 - 0.7 + i * 0.05, 8.2 + i * 0.16, -1.6, -5.5 + 0.7 - i * 0.05, 8.2 + i * 0.16, -1.6, 0.01, 4);
    b.use(paint(), '#c9cfd0').cyl(-5.5, 9.02, -1.6, 0.16, 0.12, 0.03, 10);
    b.use(mat(null, { rough: 0.8, key: 'wire' }), '#1c1712');
    b.tube([[-5.5, 8.6, -1.6], [-5.0, 5.6, -0.9], [-4.52, 4.2, 0.4]], 0.01, 4, false); // prettier-ignore
    w.phys.cyl(L.x - 5.5, L.z - 1.6, 0.12, -1, 3);
    w.mark('antenna.yard', L.x - 6.2, L.z - 0.4, PI / 2, 0);
    drive(T, L, 'wagon', '#5a6a7a', '601 RVE');
  },
  /* Armand Peltier, clocks: a sundial that is right, twice a year by an hour */
  (T, L) => {
    const { w, b } = T;
    b.push().t(-6.8, 0, 6.2);
    b.use(mat('stone'), '#c8c4b8');
    b.cyl(0, 0, 0, 0.36, 0.3, 0.12, 12);
    b.cyl(0, 0.12, 0, 0.17, 0.13, 0.8, 12, { solid: { nocam: true } });
    b.cyl(0, 0.92, 0, 0.34, 0.36, 0.07, 14);
    b.use(iron(), '#b89a4a');
    b.prism([[-0.17, 0.99], [0.2, 0.99], [0.2, 1.24]], -0.01, 0.01); // prettier-ignore
    for (let i = 0; i < 12; i++) b.box(Math.cos((i / 12) * TAU) * 0.27, 0.99, Math.sin((i / 12) * TAU) * 0.27, 0.03, 0.008, 0.03);
    w.obj.sundial = b.world(0, 1, 0);
    b.pop();
    w.mark('sundial', L.x - 6.8, L.z + 7.1, PI, 0);
    /* gravel raked into a face, one stone for each hour */
    small(b, () => {
      b.use(mat('stone'), '#a8a49a');
      for (let i = 0; i < 12; i++)
        b.sphere(-6.8 + Math.sin((i / 12) * TAU) * 1.25, 0.03, 6.2 + Math.cos((i / 12) * TAU) * 1.25, 0.12, 0.09, 0.1, 6, 4);
    });
    T.keep.push([L.x - 8.4, L.z + 4.6, L.x - 5.2, L.z + 7.8]);
    drive(T, L, 'hatch', '#4a6a7a', '312 PMT', true);
  },
  /* Mr. Koski: shovels in a row, by size, in October. Beds put to sleep under burlap */
  (T, L) => {
    const { b } = T;
    b.use(timber(), '#b89468');
    [0, 1, 2, 3].forEach((i) => {
      const x = L.W / 2 + 0.5 + i * 0.42,
        k = 1 - i * 0.16;
      b.use(timber(), '#b89468').bar(x, 0.3 * k, 3.3, x, 1.45 * k, 3.95, 0.018, 5);
      b.use(iron(), ['#5a6a72', '#7a3a2c', '#4a5a4a', '#c8a028'][i]);
      b.push().t(x, 0, 3.24).rx(0.35);
      b.box(0, 0, 0, 0.42 * k, 0.42 * k, 0.03, { r: 0.01 });
      b.pop();
    });
    b.use(timber(), '#6a5a48').box(L.W / 2 + 1.1, 1.0, 4.0, 2.0, 0.07, 0.05);
    for (let i = 0; i < 3; i++) {
      const z = -1.6 + i * 1.7;
      b.use(timber(), '#7a6448');
      for (const s of [1, -1]) b.box(-8, 0, z + s * 0.55, 3.0, 0.24, 0.05);
      for (const s of [1, -1]) b.box(-8 + s * 1.5, 0, z, 0.05, 0.24, 1.1);
      b.use(mat('fabric'), '#b8a47c').box(-8, 0.1, z, 2.9, 0.16, 1.0, { r: 0.05 });
    }
    T.keep.push([L.x - 10, L.z - 3, L.x - 6, L.z + 3.4]);
    rocker(T, L.dx - Math.sign(L.dx) * 2.4, 0.55, 5.0, 0, '#5a4a38');
  },
  /* Otto Brandt. Clara had a lamp for everything: along the walk, on the gate, in the birdhouse. They are all still there, and he keeps them clean */
  (T, L) => {
    const { b } = T,
      out: LightDef[] = [],
      s = -Math.sign(L.dx) || 1;
    for (let i = 0; i < 3; i++) for (const k of [1, -1]) out.push(pathLamp(T, L.dx + k * 0.95, 7.3 + i * 0.95, 0.55));
    for (const k of [1, -1]) out.push(pathLamp(T, k * 4.9, 6.6, 1.9, true));
    out.push(pathLamp(T, s * 7.6, 4.2, 1.3));
    /* one for the mailman, who comes at noon */
    out.push(pathLamp(T, L.dx + 2.2, 33.35 - L.z, 0.85));
    /* the birdhouse */
    b.push().t(s * 6.9, 0, 7.2);
    b.use(timber(), '#8a7458').cyl(0, 0, 0, 0.045, 0.04, 1.7, 6);
    b.use(paint(), '#e8e0cc').box(0, 1.7, 0, 0.32, 0.3, 0.3);
    b.col('#8c2f24').prism([[-0.24, 1.98], [0.24, 1.98], [0, 2.2]], -0.2, 0.2); // prettier-ignore
    const l = T.w.light(0, 1.85, 0.2, '#ffc478', 3, 2, { tag: 'win', noPool: true });
    l.on = false;
    T.G.panel(l, b, '#ffc478', 3, (q) => q.cyl(0, 1.83, 0.14, 0.05, 0.05, 0.02, 8), { off: 0.05 });
    T.G.halo(l, b.world(0, 1.86, 0.17), 0.6, '#ffb566', 0.6);
    out.push(l);
    b.pop();
    drive(T, L, 'sedan', '#4a4a40', '855 AMP');
    /* the pole for the buck, bare, because he has not gone since */
    b.use(timber(), '#7a6a54');
    for (const k of [1, -1]) {
      b.bar(-8.4 + k * 1.3, 0, -2.6, -8.4 + k * 0.95, 2.9, -2.6, 0.06, 6);
    }
    b.bar(-9.7, 2.8, -2.6, -7.1, 2.8, -2.6, 0.06, 6);
    return out;
  },
  /* Nora Laine and her Arlo: a dish that hears the whole sky and is mostly used for drying socks */
  (T, L) => {
    const { b } = T;
    b.push().t(-7.4, 0, 2.4).ry(-0.6);
    b.use(mat('concrete'), '#a8a498').box(0, 0, 0, 0.9, 0.16, 0.9);
    b.use(iron(), '#8a908e').cyl(0, 0.1, 0, 0.09, 0.08, 1.7, 8, { solid: true });
    b.t(0, 1.9, 0.1).rx(-0.75);
    b.use(mat('metal', { side: THREE.DoubleSide, rough: 0.6 }), '#c4cac8');
    b.surf(20, 4, (u, k) => {
      const a = u * TAU,
        r = k * 1.5;
      return [Math.sin(a) * r, Math.cos(a) * r, r * r * 0.2];
    });
    b.use(iron(), '#6a706c');
    for (let i = 0; i < 3; i++) b.bar(Math.sin(i * 2.1) * 1.46, Math.cos(i * 2.1) * 1.46, 0.42, 0, 0, 1.15, 0.012, 4);
    b.cyl(0, -0.05, 1.12, 0.06, 0.06, 0.14, 7);
    small(b, () => {
      b.use(paint());
      for (let i = 0; i < 6; i++) {
        const a = -0.9 + i * 0.36;
        b.col(['#c8342c', '#e8e0cc', '#3f6a8a', '#d9a03a', '#e8e0cc', '#5a7a4a'][i]);
        b.box(Math.sin(a) * 1.49, Math.cos(a) * 1.49 - 0.2, 0.46, 0.09, 0.22, 0.03, { r: 0.012 });
      }
    });
    b.pop();
    T.keep.push([L.x - 9.4, L.z + 0.4, L.x - 5.6, L.z + 4.4]);
    bicycle(b, L.dx + 1.6, 0, 6.9, 0.6, '#3f7a4a', { kid: true, down: true });
    drive(T, L, 'wagon', '#8a5a34', '276 NLA');
  },
  /* the Ruiz family: half of the house is yellow. It was a dry summer, then it was not */
  (T, L) => {
    const { w, b } = T;
    small(b, () => {
      b.use(mat('siding'), '#e2bc52');
      /* as far as his arm went from the ladder */
      const x0 = -L.W / 2 + 0.09,
        x1 = -0.4;
      b.quad(
        [x0, 3.32, 4.014],
        [x1, 3.32, 4.014],
        [x1 - 0.6, 6.0, 4.014],
        [x0, 6.0, 4.014],
        [x0 / 1.4, 2.3, x1 / 1.4, 2.3, (x1 - 0.6) / 1.4, 4.2, x0 / 1.4, 4.2],
      );
    });
    ladder(b, -1.0, 0, 6.95, PI, 6.4, -0.42, '#c8ccc8');
    small(b, () => {
      b.use(paint());
      for (const [x, z, c] of [
        [-2.0, 6.9, '#e2bc52'],
        [-2.35, 6.6, '#e2bc52'],
        [-1.7, 6.5, '#e8e0cc'],
      ] as [number, number, string][]) {
        b.col('#b8bcb8').cyl(x, 0, z, 0.09, 0.09, 0.19, 9);
        b.col(c).cyl(x, 0.185, z, 0.082, 0.082, 0.012, 9);
      }
    });
    drive(T, L, 'van', '#d8d4c4', '490 YLW');
    b.pop();
    b.use(timber(), '#a8885c');
    b.push().t(L.x + L.W / 2 + 2.3, 2.12, L.z + 0.5);
    for (const s of [1, -1]) b.box(s * 0.2, 0, 0, 0.05, 0.06, 3.4);
    for (let i = 0; i < 9; i++) b.box(0, 0.01, -1.5 + i * 0.37, 0.4, 0.035, 0.035);
    b.pop();
    void w;
    b.push().t(L.x, 0, L.z);
  },
  /* Mayor Hale: a flagpole, a sign nobody has asked him to take down, and a dog who is on nobody's side */
  (T, L) => {
    const { w, b } = T;
    b.use(paint(), '#e8e6de').cyl(-6.9, 0, 6.0, 0.05, 0.035, 7.2, 8, { solid: true });
    b.col('#d8b04a').sphere(-6.9, 7.24, 6.0, 0.08, 0.08, 0.08, 8, 6);
    w.obj.haleflag = b.world(-6.9, 7.05, 6.0);
    b.push().t(6.4, 0, 7.0).ry(0.2);
    b.use(timber(), '#8a7a60');
    for (const s of [1, -1]) b.box(s * 0.62, 0, 0, 0.05, 0.95, 0.05);
    const c = cut('hale82', 300, 170, (g, a, h) => {
      g.fillStyle = '#23405e';
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#f0ece0';
      fit(g, 'Hale', a / 2, 54, a * 0.7, 72, F.cap);
      fit(g, 'again', a / 2, 108, a * 0.5, 44, F.mk);
      fit(g, '1974 · 1978 · 1982 · 1986?', a / 2, 148, a * 0.86, 20, F.ov, 700);
    });
    b.use(paint(), '#23405e').box(0, 0.42, 0, 1.36, 0.76, 0.03);
    stick(b, c, 0, 0.8, 0.018, 1.32, 0.748);
    b.pop();
    /* the run: a wire between two posts, a worn strip, a house with a name on it */
    b.use(iron(), '#7a807c');
    for (const z of [-5.5, 3.5]) b.cyl(-8.6, 0, z, 0.05, 0.045, 1.9, 6);
    b.bar(-8.6, 1.84, -5.5, -8.6, 1.84, 3.5, 0.008, 4);
    b.push().t(-8.7, 0, -4.4).ry(0.3);
    b.use(mat('siding'), '#c4a48c').box(0, 0, 0, 1.0, 0.7, 1.1);
    b.use(mat('shingle'), '#5a4238').prism([[-0.68, 0.66], [0.68, 0.66], [0, 1.15]], -0.68, 0.68); // prettier-ignore
    b.use(paint(), '#1c1612').box(0, 0, 0.545, 0.44, 0.5, 0.02);
    small(b, () => price(b, 'Senator', 0, 0.6, 0.57, 0.5, 0.13, '#efe6cc', '#23262c'));
    b.solid(0, 0, 0, 1.1, 0.9, 1.2, { nocam: true });
    w.mark('senator', L.x - 8.4, L.z - 2.4, 0, 0);
    b.pop();
    drive(T, L, 'sedan', '#2a3038', 'MAYOR');
    void crate;
  },
];
/** folding chairs with webbing, one of them blown over */
const chairs = (T: Town, x: number, y: number, z: number) => {
  const { b } = T;
  for (const [k, yaw, c] of [
    [0, 0.3, '#3f7a5a'],
    [0.9, -0.4, '#c87a3a'],
  ] as [number, number, string][]) {
    b.push()
      .t(x - k, y, z)
      .ry(yaw);
    b.use(iron(), '#b8bebc');
    for (const s of [1, -1]) {
      b.bar(s * 0.25, 0, 0.2, s * 0.25, 0.42, -0.18, 0.012, 4);
      b.bar(s * 0.25, 0, -0.22, s * 0.25, 0.86, 0.02 - 0.3, 0.012, 4);
      b.bar(s * 0.25, 0.42, 0.22, s * 0.25, 0.42, -0.2, 0.012, 4);
    }
    b.use(mat('fabric'), c);
    b.box(0, 0.41, 0, 0.48, 0.015, 0.42);
    b.push().t(0, 0.44, -0.24).rx(-0.16);
    b.box(0, 0, 0, 0.48, 0.42, 0.015);
    b.pop();
    b.pop();
  }
};
/** split birch, stacked. L long, H high */
export const woodpile = (T: Town, x: number, z: number, yaw: number, L: number, H: number) => {
  const { b } = T,
    r = rng(Math.round(x * 7 + z) + 90);
  b.push().t(x, 0, z).ry(yaw);
  const n = Math.round(L / 0.24),
    m = Math.round(H / 0.21),
    cast = b.cast;
  shade(b, [[0, 0, 0, L - 0.1, m * 0.2, 0.36]]);
  b.cast = false;
  b.use(mat('bark'), '#b8ac98');
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n - (j % 2); i++) {
      const X = -L / 2 + 0.12 + i * 0.24 + (j % 2) * 0.12,
        q = r.r(0.085, 0.118);
      b.col(r.pick(['#cfc4ae', '#b8a88c', '#a08c70', '#d8cebc']));
      b.push()
        .t(X, 0.12 + j * 0.2, r.r(-0.03, 0.03))
        .rx(PI / 2)
        .ry(r() * 3);
      b.cyl(0, -0.21, 0, q, q, 0.42, 5);
      b.pop();
    }
  b.solid(0, 0, 0, L, H, 0.5, { nocam: true });
  b.cast = cast;
  b.pop();
};
/** hedges, sheds, washing, one doghouse, gaps to slip through. Numbers here belong to `three-gardens` */
function yards(T: Town) {
  const { w, b, fl } = T;
  for (const x of [-39, -21, -2.5, 16.5, 35.5, 54.5]) {
    if (x === -39) {
      fl.hedge(x, 11, x, 14.4);
      fl.hedge(x, 17.2, x, 22);
    } else if (x === -21)
      X.boards(w, [[x, 10], [x, 22]], 1.7); // prettier-ignore
    else fl.hedge(x, 11, x, 20.6, 1.4);
  }
  X.boards(w, [[-56, 10], [-50.4, 10]], 1.75); // prettier-ignore
  X.boards(w, [[-48.6, 10], [-33, 10]], 1.75); // prettier-ignore
  X.boards(w, [[-31, 10], [34, 10]], 1.75, '#94846e'); // prettier-ignore
  X.picket(w, [[-57.6, 10], [-57.6, 30]], { h: 1 }); // prettier-ignore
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
    b.use(iron(), '#a83a2c');
    const sx = -33.4,
      sz = 17.6;
    for (const s of [0, 3]) {
      b.bar(sx + s, 0, sz - 0.8, sx + s, 2.2, sz, 0.035);
      b.bar(sx + s, 0, sz + 0.8, sx + s, 2.2, sz, 0.035);
    }
    b.bar(sx, 2.2, sz, sx + 3, 2.2, sz, 0.04);
    for (const q of [0.8, 2.1]) {
      b.use(iron(), '#888');
      b.bar(sx + q, 2.2, sz, sx + q, 0.5, sz + 0.12, 0.007, 4);
      b.bar(sx + q + 0.42, 2.2, sz, sx + q + 0.42, 0.5, sz + 0.12, 0.007, 4);
      b.use(timber(), '#8a6a48');
      b.box(sx + q + 0.21, 0.47, sz + 0.12, 0.48, 0.03, 0.18);
    }
  }
  X.shed(w, -44, 20.4, 0.2, { w: 1.1, d: 1.0, h: 0.75, col: '#a86a44' });
  T.keep.push([-47, 11, -38, 21.5], [-34.6, 11, -29, 21], [0, 14.6, 9, 17.4]);
}
