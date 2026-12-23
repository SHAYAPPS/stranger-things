// Third Street: Ray's garage at the end of Main Street, the church, the police station, the radio station and its mast.
import { timber } from '../../kit/shade';
import * as THREE from 'three';
import type { World } from '../../core/world';
import { mat } from '../../gfx/materials';
import * as X from '../../kit/ext';
import { board, cut, fit, F, age, stick } from '../../kit/signs';
import { ladder, price, small, bicycle } from '../../kit/street';
import { church, police } from '../../kit/landmarks';
import { car } from './street';
import { glowsOf } from '../../kit/glows';
import { woodpile } from './homes';
import type { Town } from './plan';
import { lerp, PI, rng, TAU } from '../../core/util';
const paint = () => mat(null, { rough: 0.62, key: 'wpaint' });
const iron = () => mat('metal', { rough: 0.7 });
export function west(T: Town) {
  garage(T);
  const { w, L, on, fin } = T;
  /* on the rise behind the garage, where Main Street can see the hole in its tower */
  const c = church(w, -84, -27, PI / 2, { lit: on, asleep: fin });
  L.add('church', 'place', [c.light], c.belfry);
  w.obj.belfry = c.belfry;
  w.mark('church', -78.4, -27, -PI / 2, w.phys.height(-78.4, -27));
  w.mark('bellfund', -78.6, -31.4, -PI / 2, w.phys.height(-78.6, -31.4));
  T.keep.push([-103, -33, -76, -20]);
  /* the police station: it looks at the radio station all day */
  const p = police(w, -57.4, -41, -PI / 2, { lit: on, asleep: fin });
  L.add('police', 'third', [p.light], p.door);
  w.mark('police', -60.6, -41, PI / 2, w.phys.height(-60.6, -41));
  w.obj.policedoor = p.door;
  w.obj.lostbox = p.lost;
  T.keep.push([-63, -48, -48, -34]);
  X.strip(w, [[-61.2, -46.6], [-61.2, -35.4]], 2.4, { m: mat('concrete'), y: 0.05, crown: 0, col: '#d8d2c4' }); // prettier-ignore
  if (!T.fest) {
    const y = w.phys.height(-61, -50.6);
    car(T.b, 'cruiser', '#23405a', -60.2, y, -50.4, PI, 'MARROW 1');
  }
  station(T);
}

// ---------------------------------------------------------------- Maki Towing
/** The garage closes the view down Main Street. Its measures are those of the level behind the door (`loft`): front at x -76, 10 m wide, 9.2 deep */
function garage(T: Town) {
  const { w, b, G, L, on, fin, lit } = T,
    red = '#8a4a3a',
    cream = '#e6d9ba',
    Z = 4.6,
    H = 3.95,
    top = 6.85;
  b.push()
    .t(-80.6, 0, -12)
    .ry(PI / 2);
  const bd = mat('board');
  b.use(mat('concrete'), '#a8a498').box(0, -0.4, 0, 10.3, 0.44, 9.6);
  b.use(bd, red);
  /* walls: block below, boards above; the front is cut for two bays and a door */
  for (const s of [1, -1]) b.box(s * 4.9, 0, 0, 0.2, H, 2 * Z);
  b.box(0, 0, -Z + 0.1, 10, H, 0.2);
  b.box(0, 2.62, Z - 0.1, 10, H - 2.62, 0.2);
  for (const [x, W] of [
    [4.56, 0.88],
    [-4.56, 0.88],
    [0.72, 0.8],
    [-0.88, 0.52],
  ])
    b.box(x, 0, Z - 0.1, W, 2.62, 0.2);
  b.prism([[-5, H], [5, H], [0, top]], -Z, Z); // prettier-ignore
  b.solid(0, -1, 0, 10, 8, 2 * Z);
  b.use(mat('shingle'), '#4a4844');
  const sl = Math.hypot(5.55, (5.55 * (top - H)) / 5),
    an = Math.atan2(top - H, 5);
  for (const s of [1, -1]) {
    b.push()
      .t(s * 2.72, H + (top - H) / 2 - 0.02 + 0.06, 0)
      .rz(-s * an);
    b.box(0, 0, 0, sl, 0.1, 2 * Z + 0.9);
    b.pop();
  }
  b.use(paint(), cream);
  for (const s of [1, -1]) {
    b.push()
      .t(s * 2.72, H + (top - H) / 2 - 0.1, Z + 0.42)
      .rz(-s * an);
    b.box(0, -0.06, 0, sl, 0.2, 0.05);
    b.pop();
    for (const q of [1, -1]) b.box(s * 4.98, 0, q * (Z - 0.02), 0.12, H, 0.14);
  }
  /* bays: green doors in four sections, the third one with glass */
  const lamp = w.light(0, 3.6, Z + 1.6, '#ffbf78', 26, 13, { tag: 'garage', moths: true, pri: 1.1 }),
    attic = w.light(0, 4.7, Z + 0.7, '#ffb860', 7, 7, { tag: 'garage', pri: 0.9 });
  lamp.on = on;
  attic.on = on;
  const pane = cut('baypane', 140, 80, (g, a, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#c89a58');
    q.addColorStop(1, '#8a5c30');
    g.fillStyle = q;
    g.fillRect(0, 0, a, h);
    g.fillStyle = 'rgba(30,18,10,.55)';
    g.fillRect(18, 34, 46, 46);
    g.fillRect(84, 20, 8, 60);
    g.fillRect(70, 48, 60, 7);
  });
  for (const x of [2.6, -2.6]) {
    b.use(paint(), '#5a7068').box(x, 0, Z - 0.09, 3.0, 2.56, 0.05);
    b.col('#4a5e57');
    for (let i = 0; i < 4; i++) {
      b.box(x, i * 0.64, Z - 0.06, 3.0, 0.02, 0.012);
      for (let j = 0; j < 4; j++) if (i !== 2) b.box(x - 1.125 + j * 0.75, i * 0.64 + 0.1, Z - 0.058, 0.58, 0.44, 0.012);
    }
    for (let j = 0; j < 4; j++) {
      b.use(mat(null, { rough: 0.05, metal: 0.4, env: 1.6, key: 'glassdark' }), '#141c1e').pic(x - 1.125 + j * 0.75, 1.6, Z - 0.05, 0.6, 0.4);
      if (lit) G.panel(lamp, b, '#ffffff', 0.8, (q) => q.pic(x - 1.125 + j * 0.75, 1.6, Z - 0.046, 0.6, 0.4), { cut: pane });
    }
    b.use(paint(), cream);
    for (const s of [1, -1]) b.box(x + s * 1.56, 0, Z + 0.02, 0.12, 2.68, 0.06);
    b.box(x, 2.56, Z + 0.02, 3.24, 0.14, 0.08);
    b.use(iron(), '#c9cfcc').box(x, 0.3, Z - 0.045, 0.3, 0.05, 0.05);
  }
  X.door_(b, -0.15, 0.02, Z + 0.02, '#7a2f28', { w: 0.9, h: 2.05, trim: cream, glass: true, lit, by: [w, attic] });
  /* the window of the loft */
  const wy = 4.7;
  b.use(paint(), cream);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU,
      c = ((i + 1) / 20) * TAU;
    b.bar(Math.sin(a) * 0.55, wy + Math.cos(a) * 0.55, Z + 0.05, Math.sin(c) * 0.55, wy + Math.cos(c) * 0.55, Z + 0.05, 0.06, 5);
  }
  const disc = (q: { surf: any }, z: number, R = 0.52) =>
    q.surf(20, 1, (u: number, k: number) => [-Math.sin(u * TAU) * R * k, wy + Math.cos(u * TAU) * R * k, z]);
  b.use(mat(null, { rough: 0.05, metal: 0.4, env: 1.6, key: 'glassdark' }), '#141c1e');
  disc(b, Z + 0.02);
  if (lit) G.panel(attic, b, '#ffc266', 1.9, (q) => disc(q, Z + 0.026));
  b.use(paint(), cream);
  b.box(0, wy - 0.52, Z + 0.06, 0.05, 1.04, 0.04);
  b.box(0, wy - 0.025, Z + 0.06, 1.04, 0.05, 0.04);
  G.halo(attic, b.world(0, wy, Z + 0.1), 2.4, '#ffb866', 0.55);
  w.obj.loftwindow = b.world(0, wy, Z + 0.1);
  /* the sign. Linnea painted it in one afternoon and ran out of blue */
  const sg = cut('makisign', 900, 128, (g, a, h) => {
    g.fillStyle = '#efe4c8';
    g.fillRect(0, 0, a, h);
    g.save();
    g.translate(a * 0.44, h * 0.44);
    g.rotate(-0.012);
    g.fillStyle = '#23566a';
    fit(g, 'Maki Towing', 0, 0, a * 0.66, 92, F.cap);
    g.restore();
    g.fillStyle = '#a8402c';
    fit(g, 'day or night · ring twice', a * 0.44, h * 0.85, a * 0.44, 24, F.mk);
    /* a hook, and a moth sitting on it */
    g.strokeStyle = '#a8402c';
    g.lineWidth = 11;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(a * 0.89, 12);
    g.lineTo(a * 0.89, 54);
    g.arc(a * 0.875, 74, 22, -1.0, 2.7);
    g.stroke();
    g.fillStyle = '#e0a83a';
    for (const s of [1, -1]) {
      g.beginPath();
      g.moveTo(a * 0.95, 50);
      g.quadraticCurveTo(a * 0.95 + s * 40, 20, a * 0.95 + s * 34, 54);
      g.quadraticCurveTo(a * 0.95 + s * 26, 74, a * 0.95, 62);
      g.fill();
    }
    g.fillStyle = '#4a3420';
    g.fillRect(a * 0.95 - 3, 44, 6, 26);
    age(g, a, h, 0.8, 77);
  });
  b.use(timber(), '#5a4632').box(0, 2.92, Z + 0.06, 7.1, 1.06, 0.07);
  stick(b, sg, 0, 3.45, Z + 0.1, 6.9, 0.98);
  /* two gooseneck lamps look down on it */
  for (const s of [1, -1]) {
    b.use(iron(), '#2b3532');
    b.tube([[s * 2.1, 4.2, Z + 0.02], [s * 2.1, 4.52, Z + 0.24], [s * 2.1, 4.5, Z + 0.62], [s * 2.1, 4.32, Z + 0.72]], 0.02, 5); // prettier-ignore
    b.lathe(s * 2.1, 4.16, Z + 0.74, [[0.19, 0], [0.13, 0.08], [0.04, 0.15], [0.001, 0.16]], 12); // prettier-ignore
    const p = b.world(s * 2.1, 4.15, Z + 0.74);
    if (s > 0) G.bulbs.set(lamp, p);
    G.panel(lamp, b, '#ffc478', 7, (q) => q.sphere(s * 2.1, 4.16, Z + 0.74, 0.055, 0.06, 0.055, 8, 6), { off: 0.03 });
    G.halo(lamp, p, 1.7, '#ffb566', 0.75);
  }
  G.pool(lamp, [0, 0.06, Z + 1.9], 7.5, '#ffac55', 0.24);
  /* against the wall: tyres, one of them planted; the back seat of somebody's old sedan, for waiting */
  const tyre = (x: number, y: number, z: number, r = 0.33) =>
    b.lathe(x, y, z, [[r * 0.6, 0.02], [r * 0.82, 0], [r, 0.05], [r, 0.16], [r * 0.82, 0.21], [r * 0.6, 0.19], [r * 0.6, 0.02]], 14); // prettier-ignore
  b.use(mat(null, { rough: 0.85 }), '#1a1c1c');
  for (let i = 0; i < 4; i++) tyre(4.62 + 0.03 * Math.sin(i * 2), i * 0.21, Z + 0.55);
  for (let i = 0; i < 2; i++) tyre(4.0, i * 0.21, Z + 0.62, 0.36);
  b.solid(4.4, 0, Z + 0.55, 1.3, 0.9, 0.8, { nocam: true });
  b.push()
    .t(-4.6, 0.34, Z + 0.34)
    .rx(PI / 2 - 0.2);
  tyre(0, -0.1, 0, 0.36);
  b.pop();
  b.push().t(0.72, 0, Z + 0.42);
  b.use(mat('fabric'), '#6a2f30');
  b.box(0, 0.16, 0, 0.98, 0.24, 0.5, { r: 0.07 });
  b.push().t(0, 0.36, -0.2).rx(-0.2);
  b.box(0, 0, 0, 0.98, 0.5, 0.14, { r: 0.06 });
  b.pop();
  b.use(mat('brick')).box(0, 0, 0, 0.8, 0.17, 0.36);
  b.pop();
  small(b, () => {
    price(b, 'Ray is under something.|Knock on it.', -0.15, 1.62, Z + 0.075, 0.4, 0.2);
    board(b, -4.56, 1.7, Z + 0.03, 0.72, 0.9, 'Tows', { sub: '$20 in town', bg: '#efe4c8', fg: '#a8402c', key: 'tows' });
  });
  /* the pump. Its round head has not been lit since the station out on the highway opened */
  b.push().t(3.6, 0, Z + 4.4);
  b.use(mat('concrete'), '#b8b4a8').box(0, -0.1, 0, 1.0, 0.26, 2.3, { r: 0.04, solid: { nocam: true } });
  b.use(paint(), '#b83a2c');
  b.box(0, 0.16, 0, 0.56, 1.5, 0.44, { r: 0.04 });
  b.solid(0, 0, 0, 0.6, 2, 0.5, { nocam: true });
  b.col('#e8e0cc').box(0, 0.98, 0, 0.5, 0.5, 0.47, { r: 0.01 });
  b.col('#c9cfcd').box(0, 1.66, 0, 0.6, 0.07, 0.48);
  const globe = cut('gasglobe', 110, 110, (g, a) => {
    g.fillStyle = '#efe8d4';
    g.beginPath();
    g.arc(a / 2, a / 2, a / 2 - 2, 0, 7);
    g.fill();
    g.fillStyle = '#b83a2c';
    fit(g, 'Gas', a / 2, 46, a * 0.8, 48, F.cap);
    fit(g, 'once', a / 2, 82, a * 0.5, 22, F.mk);
  });
  b.use(paint(), '#d8d0b8')
    .push()
    .t(0, 1.98, 0)
    .rx(PI / 2);
  b.cyl(0, -0.09, 0, 0.25, 0.25, 0.18, 16);
  b.pop();
  for (const s of [1, -1]) {
    b.push().ry(s > 0 ? 0 : PI);
    stick(b, globe, 0, 1.98, 0.095, 0.46, 0.46);
    stick(b, cut('gauge', 120, 110, (g, a, h) => {
      g.fillStyle = '#f0ead8';
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#1c1f22';
      g.fillRect(10, 14, a - 20, 24);
      g.fillStyle = '#e8e0cc';
      fit(g, '$ 0 6 . 2 0', a / 2, 27, a * 0.7, 18, F.cp, 700);
      g.fillStyle = '#7a2a20';
      fit(g, 'dry since', a / 2, 60, a * 0.8, 20, F.mk);
      fit(g, '1979', a / 2, 88, a * 0.7, 28, F.mk);
    }), 0, 1.24, 0.24, 0.42, 0.385); // prettier-ignore
    b.pop();
  }
  b.use(mat(null, { rough: 0.85 }), '#1a1c1c');
  b.tube([[0.28, 1.35, 0.05], [0.42, 1.0, 0.1], [0.46, 0.5, 0.12], [0.38, 0.42, 0.06], [0.33, 0.8, 0.02], [0.3, 1.2, 0]], 0.018, 5); // prettier-ignore
  w.mark('pump', b.world(0, 0, 1.6).x, b.world(0, 0, 1.6).z, b.world(0, 0, 0).z < -12 ? PI : 0, 0);
  b.pop();
  w.obj.pump = b.world(3.6, 1.2, Z + 4.4);
  /* his truck, when he is in */
  if (T.v === 'day' || T.v === 'late') car(b, 'wrecker', '#2f5a4a', -2.9, 0.02, Z + 3.7, 0.04, '4402 TW');
  bicycle(b, 1.55, 0.02, Z + 0.34, PI / 2, '#3f6a8a', { lean: 0.2 });
  /* round the back: a ladder up to the hatch, which is the children's own front door */
  b.use(timber(), '#6a4a38').box(0.6, 3.55, -Z - 0.03, 1.1, 1.2, 0.06);
  b.use(paint(), cream);
  for (const s of [1, -1]) b.box(0.6 + s * 0.6, 3.5, -Z - 0.05, 0.1, 1.3, 0.08);
  b.box(0.6, 4.8, -Z - 0.05, 1.3, 0.1, 0.1);
  b.box(0.6, 3.5, -Z - 0.075, 0.03, 1.2, 0.02);
  b.use(timber(), '#7a6248').box(0.6, 5.35, -Z - 0.5, 0.14, 0.16, 1.2);
  ladder(b, 0.6, 0, -Z - 1.0, PI, 3.75, -0.245);
  woodpile(T, b.world(-3.2, 0, -Z - 0.4).x, b.world(-3.2, 0, -Z - 0.4).z, PI / 2, 2.6, 1.1);
  b.pop();
  L.add('garage', 'shop', [lamp, attic], w.obj.loftwindow, { also: ['maki.garage', 'loft'] });
  /* the yard: two shapes under canvas, a boat nobody has come for */
  const tarp = (x: number, z: number, yaw: number, col: string) => {
    b.push().t(x, 0, z).ry(yaw);
    b.use(mat('fabric'), col);
    b.surf(12, 8, (u, v) => {
      const X = (u - 0.5) * 4.9,
        Zz = (v - 0.5) * 2.5,
        c = Math.min(1, Math.max(0, 1.18 - Math.abs(v - 0.5) * 2.36)),
        r = 0.42 + 0.95 * Math.min(1, c * 3) * (0.62 + 0.38 * Math.exp(-Math.pow((u - 0.46) * 3.4, 4)));
      return [X, v === 0 || v === 1 || u === 0 || u === 1 ? 0.08 + 0.06 * Math.sin(X * 5 + Zz * 7) : r + 0.03 * Math.sin(X * 4), Zz];
    });
    b.solid(0, 0, 0, 4.8, 1.3, 2.3);
    b.pop();
  };
  tarp(-91, -8.6, 0.1, '#5a6a5a');
  tarp(-91.4, -13.4, -0.12, '#6a6458');
  b.push().t(-97.5, 0.72, -12).ry(0.3).rz(PI);
  X.boat(b, 0, 0, 0, 0, '#a83a2c', 3.8);
  b.pop();
  b.use(timber(), '#7a6a54');
  for (const s of [1, -1]) {
    b.push()
      .t(-97.5, 0, -12 + s * 1.0)
      .ry(0.3);
    b.box(0, 0.5, 0, 1.5, 0.07, 0.09);
    for (const k of [1, -1]) b.bar(k * 0.65, 0, 0.1, k * 0.55, 0.52, 0, 0.03, 4);
    b.pop();
  }
  X.boards(w, [[-100.5, -17.4], [-100.5, -4.2]], 1.7, '#8a7c68'); // prettier-ignore
  w.mark('garage', -74.9, -11.85, -PI / 2, 0)
    .mark('garage.ladder', -87, -12.6, PI / 2, 0)
    .mark('forecourt', -72.6, -12, PI / 2, 0);
  T.keep.push([-101, -18, -69, -3]);
  void lerp;
  void THREE;
}

// ---------------------------------------------------------------- the radio station
function station(T: Town) {
  const { w, b, L, on, lit } = T,
    sy = w.phys.height(-84, -48),
    con = mat('concrete');
  b.push()
    .t(-84, sy, -48)
    .ry(PI / 2);
  b.use(mat('brick'), '#e0c8b0');
  b.box(0, -1, 0, 13, 4.6, 9);
  b.solid(0, -1, 0, 13, 6, 9);
  b.use(con, '#d8d0bc');
  b.box(0, 3.6, 0, 13.6, 0.3, 9.6);
  const sign = w.light(0, 4.6, 5.2, '#ffc070', 10, 9, { tag: 'station', pri: 0.7 });
  sign.on = on;
  const c = board(b, 0, 4.55, 4.4, 5.2, 1.3, 'WMRW', { bg: '#1c2f3c', fg: '#ffb454', sub: '1310 on your dial' });
  if (lit) T.G.panel(sign, b, '#ffffff', 1.4, (q) => q.pic(0, 4.55, 4.404, 5.2, 1.3), { cut: c, off: 0.2 });
  X.door_(b, -2.4, 0, 4.55, '#8c2f24', { glass: true, lit, by: [w, sign] });
  for (const q of [1, 4]) X.window_(b, w, q, 1, 4.53, 1.8, 1.4, { lit: lit ? '#a8573a' : undefined, trim: '#e8e0cc', by: sign });
  X.door_(b, 3.6, 0, -4.55 - 0.02, '#4a5a52', { trim: '#c8c0ac' });
  b.pop();
  w.mark('stationback', -90.2, -44.4, PI / 2).mark('station', -77, -46, -PI / 2);
  T.keep.push([-98, -58, -70, -36]);
  tower(w, -100, -58, 34);
  w.obj.mast = new THREE.Vector3(-100, sy + 24, -58);
  const bd = w.light(-90.2, 2.5, -44.4, '#ffcf8a', 13, 8, { tag: 'win', moths: true });
  bd.on = !T.sun && !T.fin;
  L.add('station', 'third', [sign, bd], sign.p, { also: ['wmrw'] });
}
/** the mast of WMRW: red and white, two red lamps that breathe */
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
  const G = glowsOf(w),
    out = [];
  for (const t of [0.5, 1]) {
    const p = new THREE.Vector3(x, y + H * t, z),
      l = w.light(0, 0, 0, '#ff4a30', 0, 1, { fl: 'pulse', noPool: true, tag: 'tower' });
    l.p.copy(p);
    G.panel(l, b, '#ff4a30', 6, (g) => g.sphere(x, y + H * t, z, 0.16, 0.16, 0.16, 8, 6), { off: 0.05 });
    G.halo(l, p, 4, '#ff3a24', 0.9);
    out.push(l);
  }
  return out;
}
void rng;
