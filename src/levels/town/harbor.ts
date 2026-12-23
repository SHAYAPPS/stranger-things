// Between Shoreline Road and the water: the promenade, the pier, Captain Lund's dock, the bandstand, and a beach that ought to be nine feet under.
import { mat } from '../../gfx/materials';
import * as X from '../../kit/ext';
import { bandstand, fishTable, nets, oldPosts, shanty, tug } from '../../kit/harbour';
import { cut, fit, F, age, stick } from '../../kit/signs';
import { bottles, crate, price, small } from '../../kit/street';
import { steps } from './ground';
import type { Town } from './plan';
import { lerp, PI, rng, TAU } from '../../core/util';
const paint = () => mat(null, { rough: 0.62, key: 'wpaint' });
const iron = () => mat('metal', { rough: 0.7 });
const wood = () => mat('plank');
/** where the railing opens: Lund's place, steps to the beach, the pier, the bandstand, more steps */
const GAPS = [
  [-22.2, -2.6],
  [2.1, 4.9],
  [9.6, 14.4],
  [16.2, 18.8],
  [20.8, 38.2],
  [43.6, 46.4],
];
const LEVEL = -1.15;
export function harbor(T: Town) {
  const { w, b, L, on, fin, lit, fest } = T,
    r = rng(1951);
  // ---- the railing
  b.use(iron(), '#3c4a46');
  for (let x = -118; x < 134; x += 2.4) {
    const open = (q: number) => GAPS.some((g) => q > g[0] - 0.02 && q < g[1] + 0.02);
    if (!open(x)) b.cyl(x, 0.1, 49.8, 0.035, 0.03, 1, 6);
    const x1 = x + 2.4,
      g = GAPS.find((g) => g[1] > x && g[0] < x1);
    for (const [p, q] of g
      ? [
          [x, g[0]],
          [g[1], x1],
        ]
      : [[x, x1]])
      // prettier-ignore
      if (q > p + 0.05) {
        for (const y of [0.55, 1.05]) b.bar(p, y, 49.8, q, y, 49.8, 0.018, 4);
        if (g) b.cyl(p === x ? q : p, 0.1, 49.8, 0.035, 0.03, 1, 6);
      }
  }
  let from = -115;
  for (const g of [...GAPS, [137, 138]]) {
    w.phys.box((from + g[0]) / 2, 49.8, g[0] - from, 0.2, -1, 1.2, 0, { nocam: true });
    from = g[1];
  }
  /* as far as anybody can walk */
  for (const [x0, x1, z] of [
    [-116, -22, 50.4],
    [-22.4, -7.15, 53.9],
    [-4.85, 10.65, 57.4],
    [13.35, 58, 57.4],
    [58, 138, 50.4],
  ])
    w.phys.box((x0 + x1) / 2, z + 15, x1 - x0, 30, -9, 4, 0, { nocam: true });
  w.phys.box(58.1, 54, 0.2, 9, -9, 2, 0, { nocam: true });
  // ---- the pier
  X.dock(w, 12, 49.6, 0, 26, 2.6, 0.12);
  w.phys.box(12, 77, 4, 1.2, -4, 3);
  w.mark('pier', 12, 73, 0, 0.12).mark('pierfoot', 12, 47, 0, 0.1).mark('pierend', 12, 74.6, PI, 0.12);
  X.bench(b, 11.2, 0.12, 66, PI / 2);
  b.use(wood(), '#8a7e6a');
  for (const s of [1, -1]) {
    for (let z = 50.2; z < 72.4; z += 2.4) b.box(12 + s * 1.22, 0.12, z, 0.09, 1.02, 0.09);
    b.box(12 + s * 1.22, 1.12, 61, 0.13, 0.05, 21.9);
    b.box(12 + s * 1.22, 0.6, 61, 0.04, 0.09, 21.7);
    w.phys.box(12 + s * 1.24, 61, 0.1, 21.9, -1, 1.15, 0, { nocam: true });
  }
  /* a ring for whoever goes in, and a stick to measure what is gone */
  b.use(paint(), '#e8e2d0').box(13.16, 0.9, 57.8, 0.03, 0.72, 0.72, { r: 0.01 });
  b.use(paint());
  b.push()
    .t(13.1, 1.26, 57.8)
    .rz(PI / 2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU,
      c = ((i + 1) / 12) * TAU;
    b.col(Math.floor(i / 1.5) % 2 ? '#f0ece0' : '#c8442c').bar(
      Math.sin(a) * 0.26,
      0,
      Math.cos(a) * 0.26,
      Math.sin(c) * 0.26,
      0,
      Math.cos(c) * 0.26,
      0.055,
      6,
    );
  }
  b.pop();
  const gauge = cut('gauge51', 70, 560, (g, a, h) => {
    g.fillStyle = '#ece6d4';
    g.fillRect(0, 0, a, h);
    for (let i = 0; i < 15; i++) {
      const y = 20 + i * 36;
      g.fillStyle = '#1f2a30';
      g.fillRect(0, y - 2, i % 2 ? 16 : 26, 4);
      fit(g, String(15 - i), 48, y, 34, 25, F.ov, 800);
    }
    g.fillStyle = 'rgba(70,84,60,.55)';
    g.fillRect(0, h * 0.34, a, h * 0.66);
    g.fillStyle = '#b8302a';
    g.fillRect(0, 34, a, 4);
    fit(g, '1985', a / 2, 28, a * 0.9, 16, F.ov, 800);
    age(g, a, h, 1.4);
  });
  b.use(wood(), '#6a6052').box(9.9, -2.6, 58.6, 0.2, 4.5, 0.2);
  for (const s of [1, -1]) {
    b.push()
      .t(9.9, 0, 58.6)
      .ry(s > 0 ? PI : 0);
    stick(b, gauge, 0, 0.28, 0.104, 0.34, 2.72);
    b.pop();
  }
  w.obj.gauge = b.world(9.9, 0.6, 58.5);
  // ---- Captain Lund's: a stone apron, a dock, a tug, huts on runners
  const apron = (x0: number, x1: number, z1: number) => {
    b.use(mat('concrete'), '#ccc4b4').box((x0 + x1) / 2, -2.4, (49.3 + z1) / 2, x1 - x0, 2.5, z1 - 49.3);
    b.use(mat('stone'), '#a8a498').box((x0 + x1) / 2, -2.6, z1 - 0.1, x1 - x0 + 0.1, 2.64, 0.5, { r: 0.03 });
    w.phys.box((x0 + x1) / 2, (49.3 + z1) / 2, x1 - x0, z1 - 49.3, -4, 0.1, 0, { nocam: true });
  };
  apron(-22.2, -2.6, 53.6);
  X.dock(w, -6, 53.4, 0, 11.4, 2.2, 0.12);
  w.phys.box(-6, 65.4, 3, 1, -4, 3, 0, { nocam: true });
  const t = tug(w, -9.1, -2.0, 60.4, 0.02, { on, lit });
  L.add('dock', 'place', [t.light], t.top, { also: ['lund.dock'] });
  w.obj.tug = t.top;
  b.use(mat(null, { rough: 0.9, key: 'rope' }), '#b8a684');
  b.tube([[-7.1, 0.35, 57.4], [-7.6, -0.05, 57.2], [-8.1, 0.12, 57.0]], 0.026, 5); // prettier-ignore
  b.tube([[-7.1, 0.35, 63.6], [-7.6, 0.0, 63.9], [-8.2, 0.3, 64.2]], 0.026, 5); // prettier-ignore
  /* the hut, with a stovepipe, and whitefish in the smoke */
  b.push().t(-14.2, 0.1, 51.5);
  b.use(mat('board'), '#5a7a78').box(0, 0, 0, 3.4, 2.5, 2.5);
  b.solid(0, -1, 0, 3.4, 4, 2.5);
  b.push().ry(PI / 2);
  b.prism([[-1.25, 2.5], [1.25, 2.5], [0, 3.45]], -1.7, 1.7); // prettier-ignore
  b.pop();
  b.use(mat('shingle'), '#5a5248');
  for (const s of [1, -1]) {
    b.push()
      .t(0, 2.98, s * 0.72)
      .rx(s * 0.65);
    b.box(0, 0, 0, 3.9, 0.08, 1.85);
    b.pop();
  }
  b.use(iron(), '#4a4e4c').cyl(1.1, 2.9, -0.4, 0.09, 0.09, 1.4, 8);
  b.cyl(1.1, 4.3, -0.4, 0.17, 0.03, 0.11, 8);
  w.obj.smokehouse = b.world(1.1, 4.45, -0.4);
  b.push().ry(PI);
  X.door_(b, -0.9, 0, 1.27, '#a8402c', { trim: '#e8e2d0' });
  X.window_(b, w, 0.7, 0.95, 1.26, 1.0, 0.95, { trim: '#e8e2d0', lit: lit ? '#b0793a' : undefined, by: t.light, pic: 'lamp' });
  const sg = cut('lundfish', 420, 96, (g, a, h) => {
    g.fillStyle = '#efe6cc';
    g.fillRect(0, 0, a, h);
    g.fillStyle = '#23405a';
    fit(g, 'Lund · smoked fish', a / 2, 38, a * 0.9, 48, F.cap);
    fit(g, 'not the drugstore. That is my brother.', a / 2, 78, a * 0.9, 20, F.mk);
  });
  stick(b, sg, 0, 2.3, 1.262, 2.9, 0.66);
  b.pop();
  b.pop();
  w.mark('lund', -13.3, 48.6, 0, 0.1);
  const ft = fishTable(w, -9.6, 0.1, 51.9, PI);
  w.mark('fishtable', ft.x, ft.z, 0, 0.1);
  nets(b, -9.4, 0.1, 53.0, 0, 4.4);
  shanty(w, -20.7, 51.7, PI - 0.1, '#8a5a3a', 'Do not knock', 0.1);
  shanty(w, -18.4, 51.5, PI + 0.06, '#c8a848', 'Knock', 0.1);
  bottles(b, -16.3, 0.1, 50.4, 4, 21);
  crate(b, -11.6, 0.1, 50.6, 0.2, 'empties', 4);
  // ---- the bandstand, facing the town
  apron(20.8, 38.2, 57.1);
  const bs = bandstand(w, 29.5, 0.1, 53.5, PI, { on, fest });
  L.add('bandstand', 'place', [bs.light], bs.light.p);
  w.obj.bandstand = bs.stage;
  w.mark('bandstand', bs.stage.x, bs.stage.z, PI, bs.y);
  for (const s of [1, -1]) X.bench(b, 29.5 + s * 6.3, 0.1, 53.8, 0);
  b.use(iron(), '#3c4a46');
  for (let x = 21.2; x < 38.2; x += 2.4) {
    b.cyl(x, 0.1, 56.8, 0.05, 0.045, 0.85, 7);
    if (x < 36) b.tube(Array.from({ length: 6 }, (_, i) => [x + i * 0.48, 0.86 - 0.22 * Math.sin((i / 5) * PI), 56.8]), 0.02, 4, false); // prettier-ignore
  }
  small(b, () => {
    /* what the band left in August */
    b.use(iron(), '#8a908e');
    for (const [x, z, a] of [
      [31.4, 54.8, 0.5],
      [27.7, 54.4, -0.9],
    ]) {
      b.push().t(x, bs.y, z).ry(a);
      for (const k of [0, 2.1, 4.2]) b.bar(0, 0.3, 0, Math.sin(k) * 0.26, 0, Math.cos(k) * 0.26, 0.01, 4);
      b.bar(0, 0.28, 0, 0, 1.05, 0, 0.011, 4);
      b.push().t(0, 1.1, 0).rx(-0.4);
      b.box(0, 0, 0, 0.42, 0.28, 0.01);
      b.pop();
      b.pop();
    }
  });
  // ---- the beach: how far the lake has gone
  steps(w, 3.5, 49.6, 2.4, 0.1, -0.62, 3.4);
  steps(w, 17.5, 49.6, 2.4, 0.1, -0.62, 3.4);
  steps(w, 45, 49.6, 2.4, 0.1, -0.62, 3.4);
  const posts: [number, number, number, number][] = [];
  for (let i = 0; i < 7; i++) {
    posts.push([1.4 + r.r(-0.1, 0.1), w.phys.height(1.4, 54 + i * 1.7), 54 + i * 1.7, 1.9 - i * 0.05 + r.r(-0.3, 0.2)]);
    if (i !== 2) posts.push([3.7 + r.r(-0.1, 0.1), w.phys.height(3.7, 54 + i * 1.7), 54 + i * 1.7, 1.8 + r.r(-0.5, 0.2)]);
  }
  for (let i = 0; i < 9; i++) posts.push([47.5 + i * 1.5, w.phys.height(47.5, 58 + i * 0.7), 58 + i * 0.7, 1.5 + r.r(-0.5, 0.3)]);
  oldPosts(b, posts);
  X.boat(b, 7.4, w.phys.height(7.4, 53.6) - 0.05, 53.6, 1.2, '#a8842c', 3.4);
  /* the swimming raft. It used to be a long way out */
  b.push().t(51.6, w.phys.height(51.6, 54.4), 54.4).ry(0.4).rx(-0.13).rz(0.07);
  b.use(paint(), '#3f6a8a');
  for (const s of [1, -1]) for (const q of [1, -1]) {
      b.push().t(s * 0.95, 0.27, q * 0.9).rx(PI / 2);
      b.cyl(0, -0.45, 0, 0.27, 0.27, 0.9, 12);
      b.pop();
    } // prettier-ignore
  b.use(wood(), '#b8a888');
  for (let i = 0; i < 13; i++) b.box(-1.44 + i * 0.24, 0.55, 0, 0.2, 0.06, 2.8);
  b.use(iron(), '#a8b0ae');
  for (const s of [1, -1]) b.tube([[1.5, -0.1, s * 0.25], [1.5, 1.0, s * 0.25], [1.2, 1.15, s * 0.25], [1.1, 0.62, s * 0.25]], 0.022, 5); // prettier-ignore
  for (let i = 0; i < 3; i++) b.bar(1.5, 0.1 + i * 0.25, -0.25, 1.5, 0.1 + i * 0.25, 0.25, 0.018, 4);
  small(b, () => price(b, 'No diving', 0, 0.63, 1.42, 0.7, 0.13, '#e8e2d0', '#a8302a'));
  b.solid(0, 0, 0, 3, 0.62, 2.8, { nocam: true });
  b.pop();
  /* a ring of stones and last summer's fire; stones the size of loaves everywhere else */
  b.use(mat('stone'), '#9a968c');
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    b.sphere(18.4 + Math.cos(a) * 0.5, w.phys.height(18.4, 55) + 0.05, 55 + Math.sin(a) * 0.5, 0.15, 0.11, 0.13, 6, 4);
  }
  small(b, () => {
    b.use(mat('bark'), '#1c1a18');
    for (let i = 0; i < 4; i++)
      b.bar(18.2 + i * 0.1, w.phys.height(18.4, 55) + 0.06, 54.75 + i * 0.05, 18.6 - i * 0.12, w.phys.height(18.4, 55) + 0.13, 55.3, 0.035, 5);
    b.use(mat('stone'));
    for (let i = 0; i < 110; i++) {
      const x = r.r(-2, 58),
        z = r.r(51.5, 59);
      if (Math.abs(x - 12) < 1.8 || (x > 20.4 && x < 38.6)) continue;
      const q = r.r(0.05, 0.24);
      b.col(r.pick(['#a8a49a', '#8a8a84', '#b8a898', '#7a7c7a']));
      b.sphere(x, w.phys.height(x, z) + q * 0.2, z, q, q * 0.6, q * r.r(0.7, 1), 6, 4);
    }
  });
  bottles(b, 18.9, w.phys.height(18.9, 54.2) + 0.01, 54.2, 3, 31);
  /* a log to sit on */
  b.push()
    .t(17.0, w.phys.height(17, 55.4) + 0.16, 55.4)
    .rx(PI / 2);
  b.use(mat('birch')).cyl(0, -0.95, 0, 0.17, 0.15, 1.9, 9);
  b.pop();
  // ---- the promenade
  for (const x of [-100, -78, -52, -24.6, 7, 52, 74, 108]) X.bench(b, x, 0.1, 48.4, 0);
  X.booth(w, 60, 44.9, PI, on);
  w.obj.phoneshore = w.obj.phone;
  X.hydrant(b, -56, 0.1, 35.3);
  for (const x of [-50, 9.6, 41]) X.bin(b, x, 0.1, 48.8);
  /* a stone, where the last truck stopped */
  b.push().t(15.4, 0, 44.6).ry(PI);
  b.use(mat('stone'), '#b0aca2').box(0, -0.2, 0, 1.5, 1.2, 0.5, { r: 0.1, solid: { nocam: true } });
  const st = cut('stone51', 300, 190, (g, a, h) => {
    g.fillStyle = 'rgba(40,34,28,.88)';
    fit(g, '1951', a / 2, 40, a * 0.5, 54, F.cap);
    ['The town of Marrow', 'stood two miles down the lake', 'and came here on trucks.', 'One bell stayed.'].forEach((q, i) =>
      fit(g, q, a / 2, 88 + i * 27, a * 0.92, 24, F.cp, 700),
    );
  });
  stick(b, st, 0, 0.5, 0.254, 1.2, 0.76);
  w.obj.stone51 = b.world(0, 0.6, 0.3);
  b.pop();
  w.mark('stone51', 15.4, 43.0, 0, 0);
  void lerp;
  void fin;
}
export const WATER = LEVEL;
