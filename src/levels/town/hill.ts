// The hill behind Main Street. It had a rope tow until 1971; now it has a path, a telescope, a water tower and, in a clearing, the county's plow.
import { timber } from '../../kit/shade';
import * as THREE from 'three';
import { mat } from '../../gfx/materials';
import * as X from '../../kit/ext';
import { plow, telescope, waterTower } from '../../kit/landmarks';
import { cut, fit, F, age, stick, lay } from '../../kit/signs';
import { logBench, price, small } from '../../kit/street';
import { height, hides, onHill, PLOW, run, TOWER, VIEW, type Town } from './plan';
import { onPath } from './ground';
import { far, kept } from './nature';
import { lowLight } from './telescope';
import { lerp, PI, rng, TAU } from '../../core/util';
const paint = () => mat(null, { rough: 0.62, key: 'wpaint' });
const iron = () => mat('metal', { rough: 0.7 });
export function hill(T: Town) {
  const { w, b, L, fin } = T;
  const wt = waterTower(w, TOWER.x, TOWER.z, 0.12, 21, true);
  L.add('watertower', 'place', [wt.light], wt.top);
  w.mark('watertower', TOWER.x - 1, TOWER.z + 6.6, PI, height(TOWER.x - 1, TOWER.z + 6.6));
  const p = plow(w, PLOW.x, PLOW.z, 0.5);
  L.add('plow', 'place', [p.light], p.light.p, { also: ['windrow'] });
  w.obj.plow = p.cab;
  w.mark('plow', PLOW.x + 2.6, PLOW.z + 1.4, -PI / 2, height(PLOW.x + 2.6, PLOW.z + 1.4));
  yard(T);
  overlook(T);
  tow(T);
  woods(T);
  void fin;
}
/** sand for the roads, under a roof on posts */
function yard(T: Town) {
  const { w, b } = T,
    x = PLOW.x + 6.4,
    z = PLOW.z - 5.2,
    y = height(x, z);
  b.push().t(x, y, z).ry(-0.4);
  b.use(timber(), '#6a5a48');
  for (const s of [1, -1])
    for (const q of [1, -1]) b.box(s * 2.7, -1, q * 1.9, 0.2, 4.2 + (q < 0 ? -0.5 : 0), 0.2, { rot: true, solid: { nocam: true } });
  b.use(mat('metal'), '#7a5a4a');
  b.push().t(0, 3.05, 0).rx(0.125);
  b.box(0, 0, 0, 6.4, 0.06, 4.8);
  b.pop();
  b.use(mat('dirt'), '#e0cca8');
  b.surf(16, 6, (u, v) => {
    const a = u * TAU,
      r = v * 2.5;
    return [Math.sin(a) * r, 1.75 * Math.pow(1 - v, 0.8) - 0.25 + 0.1 * Math.sin(a * 5) * v * (1 - v), Math.cos(a) * r * 0.75];
  }, { closed: true, flip: true }); // prettier-ignore
  b.solid(0, -0.5, 0, 3.6, 1.6, 2.6);
  b.use(iron(), '#8a908e');
  b.push().t(1.6, 0.6, 1.35).rx(-0.4).rz(0.1);
  b.use(timber(), '#b89468').cyl(0, 0, 0, 0.018, 0.018, 1.3, 6);
  b.use(iron(), '#6a7270').box(0, -0.36, 0.02, 0.26, 0.38, 0.02);
  b.pop();
  b.pop();
  T.keep.push([48, -72, 70, -54]);
}
/** The end of the path. A deck, a telescope, a bench, and a brass plate that tells you what you are looking at */
function overlook(T: Town) {
  const { w, b } = T,
    y = VIEW.y + 0.16,
    { x, z } = VIEW;
  b.push().t(x, y, z);
  b.use(timber(), '#9a8a70');
  for (let i = 0; i < 30; i++) b.box(-3.55 + i * 0.245, -0.06, 0.6, 0.225, 0.06, 5.2);
  b.use(timber(), '#6a5a44');
  for (const q of [-1.8, 0.6, 3.05]) b.box(0, -0.3, q, 7.3, 0.24, 0.14);
  for (const s of [1, -1]) for (const q of [-1.8, 3.05]) b.box(s * 3.4, -2.4, q, 0.18, 2.3, 0.18, { rot: true });
  b.solid(0, -2, 0.6, 7.35, 2, 5.2);
  /* rail on the three sides one could fall from */
  for (const [x0, z0, x1, z1] of [
    [-3.6, 3.1, 3.6, 3.1],
    [-3.6, 0.4, -3.6, 3.1],
    [3.6, 0.4, 3.6, 3.1],
  ]) {
    // prettier-ignore
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.8));
    for (let i = 0; i <= n; i++) b.box(lerp(x0, x1, i / n), 0, lerp(z0, z1, i / n), 0.1, 1.02, 0.1);
    b.push()
      .t((x0 + x1) / 2, 0, (z0 + z1) / 2)
      .ry(x0 === x1 ? PI / 2 : 0);
    const W = Math.hypot(x1 - x0, z1 - z0);
    b.box(0, 1.0, 0, W + 0.1, 0.055, 0.16);
    b.box(0, 0.5, 0, W, 0.09, 0.04);
    b.solid(0, 0, 0, W, 1.05, 0.12, { nocam: true });
    b.pop();
  }
  /* what is where */
  b.push().t(-1.5, 0, 2.72);
  b.use(mat('stone'), '#b0aca2').cyl(0, 0, 0, 0.2, 0.16, 0.9, 9, { solid: { nocam: true } });
  b.use(iron(), '#8a7242').cyl(0, 0.9, 0, 0.42, 0.42, 0.045, 20);
  const c = cut('whatiswhere', 300, 300, (g, a) => {
    const q = g.createRadialGradient(a / 2, a / 2, 10, a / 2, a / 2, a / 2);
    q.addColorStop(0, '#a88c52');
    q.addColorStop(1, '#7a6236');
    g.fillStyle = q;
    g.beginPath();
    g.arc(a / 2, a / 2, a / 2 - 1, 0, 7);
    g.fill();
    g.strokeStyle = g.fillStyle = '#2f2412';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(a / 2, a / 2, a / 2 - 10, 0, 7);
    g.stroke();
    /* canvas up is the hill behind you, down is the lake */
    const P: [number, string, string?][] = [
      [90, 'the pier'],
      [128, 'ore dock'],
      [162, 'church', 'no bell'],
      [50, 'Old Marrow', 'straight down'],
      [16, 'school'],
      [-90, 'more hill'],
    ];
    for (const [d, t, u] of P) {
      g.save();
      g.translate(a / 2, a / 2);
      g.rotate((d * PI) / 180);
      g.beginPath();
      g.moveTo(30, 0);
      g.lineTo(130, 0);
      g.moveTo(130, 0);
      g.lineTo(120, -6);
      g.moveTo(130, 0);
      g.lineTo(120, 6);
      g.stroke();
      const k = d > 90 || d < -80 ? -1 : 1;
      if (k < 0) g.rotate(PI);
      fit(g, t, k * 78, -10, 88, 17, F.cp, 700);
      if (u) fit(g, u, k * 76, 12, 80, 13, F.cp, 700);
      g.restore();
    }
    fit(g, 'You', a / 2, a / 2, 40, 22, F.cap);
  });
  lay(b, c, 0, 0.947, 0, 0.82, 0.82);
  w.obj.plate = b.world(0, 1, 0);
  b.pop();
  b.pop();
  /* close to the rail: whoever looks steeply down must see the backs of the shops and not the rail */
  const t = telescope(w, x + 1.4, y, z + 2.72, 0);
  t.head.rotation.x = 0.17;
  w.obj.telescope = t;
  if (!T.sun && !T.fin) lowLight(w);
  /* somebody carved the year off again */
  logBench(b, x - 0.6, y, z - 1.35, 0, 'R + L|home before the lamps');
  w.mark('overlook', x + 1.4, z + 1.55, 0, y)
    .mark('overlook.bench', x - 0.6, z - 0.7, 0, y)
    .mark('overlook.rail', x - 0.4, z + 2.4, 0, y);
  small(b, () => {
    b.use(timber(), '#6a5a44').box(x - 3.62, y - 0.02, z + 0.4, 0.11, 1.06, 0.11);
    b.push()
      .t(x - 3.69, y + 0.8, z + 0.4)
      .ry(-PI / 2);
    price(b, 'Telescope: turn it|gently. It has seen|a lot. D. Hale, Mayor', 0, 0, 0, 0.34, 0.24);
    b.pop();
  });
  T.keep.push([x - 6, z - 5, x + 6, z + 8]);
}
/** The rope tow: an old engine in a hut, wheels on poles, a rope that stops halfway */
function tow(T: Town) {
  const { b } = T,
    A = [-15, -42],
    B = [-20.5, -86],
    n = 6,
    P: THREE.Vector3[] = [];
  const yaw = Math.atan2(B[0] - A[0], B[1] - A[1]);
  for (let i = 0; i <= n; i++) {
    const x = lerp(A[0], B[0], i / n),
      z = lerp(A[1], B[1], i / n),
      y = height(x, z);
    b.push().t(x, y, z).ry(yaw);
    b.use(timber(), '#7a6a56');
    b.cyl(0, -0.6, 0, 0.14, 0.1, 5.2, 7, { solid: { nocam: true } });
    b.box(0, 4.1, 0, 2.2, 0.16, 0.16);
    b.use(mat(null, { rough: 0.85 }), '#2a2c2c');
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.9, 3.86, 0)
        .rz(PI / 2);
      b.cyl(0, -0.06, 0, 0.24, 0.24, 0.12, 12);
      b.pop();
    }
    P.push(b.world(0.9, 3.62, 0), b.world(-0.9, 3.62, 0));
    b.pop();
  }
  b.use(mat(null, { rough: 0.9, key: 'rope' }), '#8a8068');
  for (const s of [0, 1])
    for (let i = 0; i < n; i++) {
      const a = P[i * 2 + s],
        c = P[(i + 1) * 2 + s];
      if (s && i === 3) {
        /* and here it came down */
        b.tube([[a.x, a.y, a.z], [lerp(a.x, c.x, 0.12), a.y - 2.4, lerp(a.z, c.z, 0.12)], [lerp(a.x, c.x, 0.2), height(lerp(a.x, c.x, 0.2), lerp(a.z, c.z, 0.2)) + 0.03, lerp(a.z, c.z, 0.2)], [lerp(a.x, c.x, 0.34) + 0.8, height(lerp(a.x, c.x, 0.34) + 0.8, lerp(a.z, c.z, 0.34)) + 0.03, lerp(a.z, c.z, 0.34)]], 0.02, 4, false); // prettier-ignore
        continue;
      }
      b.tube([0, 0.25, 0.5, 0.75, 1].map((t) => [lerp(a.x, c.x, t), lerp(a.y, c.y, t) - 1.8 * t * (1 - t), lerp(a.z, c.z, t)]), 0.02, 4, false); // prettier-ignore
    }
  /* the engine, out of a 1938 hearse, in its own small house */
  const x = A[0] + 0.6,
    z = A[1] + 4.6,
    y = height(x, z);
  b.push()
    .t(x, y, z)
    .ry(yaw + PI);
  b.use(mat('board'), '#7a4a3a').box(0, -0.4, 0, 2.6, 2.5, 2.2);
  b.solid(0, -1, 0, 2.6, 4, 2.2);
  b.use(mat('shingle'), '#4a4a44');
  b.push().t(0, 2.32, 0).rx(0.2);
  b.box(0, 0, 0, 3.1, 0.08, 2.9);
  b.pop();
  X.door_(b, -0.5, 0, 1.13, '#4a3a2c', { trim: '#8a7a60' });
  const c = cut('towsign', 330, 200, (g, a, h) => {
    g.fillStyle = '#e4dac0';
    g.fillRect(0, 0, a, h);
    g.fillStyle = '#23405a';
    fit(g, 'Marrow Hill', a / 2, 42, a * 0.86, 56, F.cap);
    g.fillStyle = '#a8302a';
    fit(g, 'Rope tow 10¢', a / 2, 92, a * 0.7, 36, F.ov, 800);
    g.fillStyle = '#23303a';
    fit(g, 'Closed since 1971.', a / 2, 136, a * 0.8, 28, F.mk);
    fit(g, 'The snow is still free.', a / 2, 170, a * 0.84, 28, F.mk);
    age(g, a, h, 1.6);
  });
  b.use(timber(), '#6a5a44').box(0.62, 0.95, 1.12, 1.06, 0.72, 0.04);
  stick(b, c, 0.62, 1.31, 1.145, 1.0, 0.61);
  b.pop();
  T.w.mark('tow', x + 0.4, z + 2.4, PI, height(x + 0.4, z + 2.4));
  T.keep.push([x - 2, z - 3, x + 2, z + 3]);
}
/** October on the hill: spruce behind, birch and maple in front, and nothing that stands in the way of the view */
function woods(T: Town) {
  const r = rng(1987);
  let sd = 200;
  const free = (x: number, z: number, h: number) =>
    !kept(T, x, z, 1.5) &&
    Math.abs(x + 66) > 5.4 &&
    Math.abs(x - 84) > 5.4 &&
    onPath(x, z) > 2.2 &&
    run(x, z) < 0.12 &&
    !hides(x, z, height(x, z) + h);
  const put = (x: number, z: number, near: boolean) => {
    const k = r(),
      h = near ? r.r(6, 8.5) : k < 0.5 ? r.r(9, 15) : r.r(7, 10.5);
    if (!free(x, z, h * 1.02)) return;
    sd++;
    far(T, !near && k < 0.5 ? 'p' : k < 0.72 ? 'b' : 'm', x, z, h, sd);
  };
  /* a grid shaken by the shoulders: no two trees in one place, no holes */
  for (let x = -116; x < 148; x += 6.6)
    for (let z = -112; z < -36; z += 7.4) {
      const X = x + r.r(-2.6, 2.6),
        Z = z + r.r(-2.8, 2.8);
      if (Z < -98 && r() < 0.35) continue;
      if (onHill(X, Z) < 0.2 && r() < 0.42) continue;
      put(X, Z, Z > -52);
    }
  /* three birches in the middle of the run, small, for scale */
  for (const [x, z] of [
    [-9, -57],
    [-11.4, -55.6],
    [33, -49],
  ]) {
    // prettier-ignore
    sd++;
    if (!hides(x, z, height(x, z) + 4.2)) T.fl.birch(x, z, { h: 4.2, seed: sd });
  }
}
