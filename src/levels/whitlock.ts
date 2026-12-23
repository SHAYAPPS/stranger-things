// 120 Shoreline Road: the Whitlocks. The same company built it in the same summer as the Makis' next door, so the stove is where
// you think it is. Nothing else is. They came from Detroit in May; half the boxes are still shut, and the good things are out.
import * as THREE from 'three';
import { World, applyEnv, type Env } from '../core/world';
import { E } from '../core/engine';
import { Builder } from '../gfx/builder';
import { mat } from '../gfx/materials';
import { halo, motes } from '../gfx/fx';
import * as N from '../kit/int';
import { C, clamp, lerp, PI, smooth, V } from '../core/util';
import { Blank, Forty, line, type Spot } from './whitlock/lanterns';
import { bench, counter, papers, photographs, radio, sewing, steam, stove, wallClock } from './whitlock/kitchen';
import { box, hall, living, stairs } from './whitlock/rooms';
import { cloth, clothMat, print } from './whitlock/prints';
import { outside } from './whitlock/outside';
import { LORRAINE, MARCUS, MARCUS_OUT } from './whitlock/people';
export { FORTY } from './whitlock/lanterns';
export { BIRTHDAY, NOTES } from './whitlock/prints';
export { LORRAINE, MARCUS, MARCUS_OUT, SAYS } from './whitlock/people';
export { drawCurtain, whitlockLife } from './whitlock/life';
/** `thu`: five in the afternoon, the sun still over the hill. `dark`: the same evening, two hours later */
export type WhitlockV = 'thu' | 'dark';
const H = 2.62,
  U = 2.86,
  GY = -0.55;
/** the light outside, from five o'clock (0) through sunset (about .45) and dusk (.7) to night (1) */
const SKY: [k: number, top: string, mid: string, low: string, cc: string, cl: string, hs: string, hg: string, hi: number, sun: string, si: number][] =
  [
    [0, '#5d8ab4', '#b8c4bc', '#f2cc94', '#a8b0b4', '#ffe6c0', '#c8c6c6', '#a87f54', 1.12, '#ffd49c', 5.6],
    [0.32, '#4d74a4', '#d0ae94', '#f6ae62', '#8c8a98', '#ffc890', '#bcaeae', '#a0744a', 1.08, '#ffae5e', 5],
    [0.5, '#38517f', '#b87e78', '#ee8a4c', '#54506c', '#f09468', '#9c8c98', '#8a6244', 1.0, '#ff8a48', 1.8],
    [0.7, '#1b2850', '#5a4a70', '#a8645a', '#2c2a48', '#8a5464', '#807690', '#6e5440', 0.92, '#8a90d0', 0.25],
    [1, '#0a1330', '#1a2444', '#343a5c', '#141a30', '#2c3454', '#68668a', '#5c4836', 0.86, '#93aee4', 0.8],
  ];
/** where the sun stands. It goes down behind the shops, and the last thing it finds is the shelf with the card on it */
const sunAt = (k: number): [number, number, number] =>
  k > 0.6 ? [0.42, 0.6, -0.68] : [lerp(-0.24, -0.6, smooth(0, 0.5, k)), lerp(0.42, 0.055, smooth(0, 0.55, k)), lerp(-0.88, -0.78, smooth(0, 0.5, k))];
const env = (): Env => ({
  interior: true,
  sky: {
    top: '#5d8ab4',
    mid: '#b8c4bc',
    low: '#f2cc94',
    cloud: 0.55,
    cloudCol: '#a8b0b4',
    cloudLit: '#ffe6c0',
    sun: sunAt(0),
    sunCol: '#ffd9a0',
    sunSize: 1,
  },
  fog: { c: '#c8bca4', d: 0.0032, max: 0.85 },
  sun: { c: '#ffd49c', i: 5.6, dir: sunAt(0) },
  hemi: { s: '#c8c6c6', g: '#a87f54', i: 1.12 },
  env: 0.5,
  rim: '#4a3a34',
  amb: 'house',
  post: { exposure: 1.02, bloom: 0.46, sat: 1.06, shadow: '#80808e', high: '#968670', vig: 0.4 },
});
export function whitlock(v: WhitlockV = 'thu'): World {
  const w = new World(0),
    b = w.b,
    S = print();
  w.name = 'whitlock';
  w.env = env();
  w.phys.height = (x, z) => (Math.abs(x) < 5.2 && z > -4.4 && z < 4.3 ? -0.4 : GY);
  w.phys.bounds = [-4.9, -4.12, 1.82, 4.12];
  w.surf = (x, z) => (z < -0.3 && x < -0.9 ? 'tile' : 'wood');
  const apricot = mat('plaster', { bump: 0.2 }),
    old = mat('stripes'),
    pan = mat('panel'),
    sid = mat('siding'),
    A = '#e6ad7c',
    O = '#e0cc9c',
    P = '#e8c8a0',
    SC = '#8fa4ac',
    trim = '#f0e6cf',
    out = { out: sid, oc: SC, trim },
    win = (u: number, W = 1.25): N.Op => ({ u, w: W, k: 'win', y0: 0.86, y1: 2.12 });
  // ---- floors. Marcus took up the carpet in the front room the first weekend. There was good wood under it
  N.floor(w, -5, -0.2, -0.9, 4.2, 0, mat('parquet'), '#c89c6c');
  N.floor(w, -5, -4.2, -0.9, -0.2, 0, mat('lino'), '#dccaa2');
  N.floor(w, -0.9, -4.2, 1.9, 4.2, 0, mat('parquet'), '#d8b890');
  // ---- walls, exactly where the Makis' are
  N.wall(w, 5, 4.2, -5, 4.2, H, { in_: old, ic: O, ...out, ops: [{ u: 4.4, w: 0.94, k: 'door', y1: 2.08 }, win(7.9, 2.1), win(1.6, 1.2)] });
  N.wall(w, -5, 4.2, -5, -0.2, H, { in_: old, ic: O, ...out, ops: [win(2.4, 1.2)] });
  N.wall(w, -5, -0.2, -5, -4.2, H, { in_: apricot, ic: A, ...out, ops: [win(2.2, 1.15)] });
  N.wall(w, -5, -4.2, -0.9, -4.2, H, { in_: apricot, ic: A, ...out, ops: [win(1.9, 1.3), { u: 3.55, w: 0.86, k: 'door' }] });
  N.wall(w, -0.9, -4.2, 5, -4.2, H, { in_: pan, ic: P, ...out, ops: [win(4.3, 1.1)] });
  N.wall(w, 5, -4.2, 5, 4.2, H, { in_: old, ic: '#c8d0c0', ...out, ops: [win(4.2)] });
  N.wall(w, -5, -0.2, -0.9, -0.2, H, { in_: old, ic: O, out: apricot, oc: A, trim, ops: [{ u: 2.4, w: 1.7, k: 'arch', y1: 2.16 }] });
  N.wall(w, -0.9, 4.2, -0.9, -0.2, H, { in_: pan, ic: P, out: old, oc: O, trim, ops: [{ u: 1.9, w: 1.7, k: 'arch', y1: 2.16 }] });
  N.wall(w, -0.9, -0.2, -0.9, -4.2, H, { in_: pan, ic: P, out: apricot, oc: A, trim, ops: [{ u: 2.2, w: 0.92, k: 'door' }] });
  N.wall(w, 1.9, -4.2, 1.9, 4.2, H, { in_: old, ic: '#c8d0c0', out: pan, oc: P, trim, ops: [{ u: 7.3, w: 0.88, k: 'door' }] });
  w.obj.room = new N.Door(w, 1.9, 0, 3.1, -PI / 2, { col: '#a8784c' });
  w.obj.front = new N.Door(w, 0.6, 0, 4.2, 0, { w: 0.92, h: 2.05, col: '#a83a28', dir: 1 });
  w.obj.back = backDoor(w);
  const cl = mat('plaster', { bump: 0.2 });
  for (const [a, c, d, e] of [
    [-5, -4.2, 1.0, 4.2],
    [1.9, -4.2, 5, 4.2],
    [1.0, 2.0, 1.9, 4.2],
    [1.0, -4.2, 1.9, -2.5],
  ])
    N.ceil(w, a, c, d, e, H, cl, '#f2ead6');
  stairs(w, U, H);
  // ---- the floor above, for whoever looks at the house from the yard, and to keep the sun out
  b.use(sid, SC);
  for (const [x, z, W, D] of [
    [0, 4.12, 10, 0.16],
    [0, -4.12, 10, 0.16],
    [4.92, 0, 0.16, 8.4],
    [-4.92, 0, 0.16, 8.4],
  ])
    b.box(x, H, z, W, U + 2.5 - H, D);
  b.use(mat('shingle'), '#54464a');
  b.push()
    .t(0, U + 2.52, 0)
    .ry(PI / 2);
  b.prism(
    [
      [-4.9, 0],
      [4.9, 0],
      [0, 3.1],
    ],
    -5.4,
    5.4,
  );
  b.pop();
  // ---- the kitchen
  bench(w);
  w.obj.table = V(-3.15, 0.76, -2.0);
  counter(w);
  stove(w, [-4.62, 0, -2.75, PI / 2]);
  w.obj.stove = V(-4.5, 1.0, -2.75);
  steam(w, V(-4.5, 1.08, -2.56), 8, 0.2, 0.8, 0.17);
  N.fridge(w, [-4.6, 0, -0.72, PI / 2], '#e8dcc0');
  radio(w, [-2.32, 0.9, -3.98, 0.12]);
  sewing(w);
  photographs(w);
  papers(w);
  box(w, 'b break', -4.68, 0, -1.47, PI / 2, 0.44, 0.34, 0.4);
  box(w, 'b broke', -4.7, 0.34, -1.46, PI / 2 - 0.07, 0.4, 0.27, 0.36, false);
  /* curtains from the same eleven yards. The one at the side window does not move */
  b.use(clothMat(), '#ffffff');
  hung(b, -4.83, -2.4, PI / 2, 1.15);
  b.use(mat('metal', { rough: 0.5 }), '#b8905a');
  b.bar(-4.83, 2.25, -3.2, -4.83, 2.25, -1.6, 0.011, 6);
  b.bar(-4.0, 2.25, -4.03, -2.2, 2.25, -4.03, 0.011, 6);
  const curtain = sinkCurtain(w);
  w.obj.curtain = curtain.set;
  w.obj.curtainAt = V(-3.1, 1.5, -4.0);
  w.obj.window = V(-3.1, 1.5, -4.1);
  const clock = wallClock(w, [-1.98, 2.36, -4.12, 0], 0.13, '#2f6a66', (q) => S.pic(q, 'dial', 0, 0, 0.0005, 0.985, 0.985)),
    clock2 = wallClock(w, [1.815, 1.75, 2.6, -PI / 2], 0.13, '#8a5a34', (q) => S.pic(q, 'dial', 0, 0, 0.0005, 0.985, 0.985));
  // ---- hall and front room
  hall(w);
  living(w);
  b.use(mat('curtain', { side: THREE.DoubleSide, rough: 1 }), '#3f7a76');
  hungWide(b, -2.9, 4.05, 2.1);
  hung(b, -4.83, 1.8, PI / 2, 1.2);
  b.use(mat('metal', { rough: 0.5 }), '#b8905a');
  b.bar(-4.2, 2.25, 4.05, -1.62, 2.25, 4.05, 0.011, 6);
  b.bar(-4.83, 2.25, 1.0, -4.83, 2.25, 2.6, 0.011, 6);
  // ---- lamps
  const shade = mat('fabric', {
    map: cloth(),
    emissive: '#ffb468',
    ei: 0,
    side: THREE.DoubleSide,
    rough: 1,
    key: 'whitlock shade',
  }) as THREE.MeshStandardMaterial;
  shade.emissiveMap = cloth();
  const kl = N.lamp(w, [-3.15, H, -2.0, 0], 'bare', { i: 7.5, r: 7.5, drop: 0.7, tag: 'lamps', pri: 1.6, on: false }),
    hl = N.lamp(w, [0.1, H, 1.2, 0], 'ceil', { i: 9, r: 8, drop: 0.22, shade: '#e8d8b4', tag: 'lamps', on: false }),
    ll = N.lamp(w, [-3.69, 0.86, 0.06, 0], 'bare', { i: 5.5, r: 6, drop: -0.44, tag: 'lamps', on: false });
  b.use(shade, '#ffffff');
  const drum = (x: number, y: number, z: number, r0: number, r1: number, h: number) =>
    b.surf(28, 1, (u, q) => [x + Math.sin(u * 6.2832) * lerp(r0, r1, q), y + h * q, z + Math.cos(u * 6.2832) * lerp(r0, r1, q)], {
      us: 2.4,
      vs: 0.55,
      closed: true,
    });
  drum(-3.15, 1.74, -2.0, 0.25, 0.21, 0.22);
  drum(-3.69, 1.2, 0.06, 0.17, 0.11, 0.21);
  b.use(mat(null, { rough: 0.25, key: 'china' }), '#2f6a66');
  b.lathe(
    -3.69,
    0.86,
    0.06,
    [
      [0.07, 0],
      [0.09, 0.05],
      [0.075, 0.15],
      [0.03, 0.22],
      [0.014, 0.24],
      [0.014, 0.4],
    ],
    18,
  );
  w.key = { p: V(-3.15, 1.8, -2.0), t: V(-3.15, 0, -2.0), c: C('#ffc684'), i: 0, ang: 1.1, r: 6 };
  let shone = -1;
  w.ups.push(() => {
    /* the shade glows and the shadows under the table are there only while the lamp is */
    if (Math.abs(shone - kl.v) < 0.002) return;
    shone = kl.v;
    shade.emissiveIntensity = 0.5 * Math.max(kl.v, ll.v);
    if (E.world === w) E.pool.key.intensity = 3 * kl.v;
  });
  let byHand = false;
  const lampsOn = (on: boolean) => {
    kl.on = ll.on = hl.on = on;
  };
  /** the lamps in the house, as with the switch by the door */
  w.obj.lamps = (on: boolean) => {
    byHand = true;
    lampsOn(on);
  };
  w.obj.lampIsOn = () => kl.on;
  w.obj.switch = V(-1.02, 1.25, -1.86);
  b.use(mat(null, { rough: 0.25, key: 'china' }), '#f0e8d4');
  b.box(-0.984, 1.18, -1.72, 0.01, 0.115, 0.075, { r: 0.003 });
  b.use(mat(null, { rough: 0.45, key: 'iblack' }), '#2a2620');
  b.box(-0.992, 1.232, -1.72, 0.012, 0.022, 0.009);
  // ---- forty lanterns, less one
  const stand = (n: string, x: number, y: number, z: number, yaw: number, group: string, s = 1): Spot => ({ n, p: V(x, y, z), yaw, group, s }),
    K = 'kitchen',
    F = 'front',
    spots: Spot[] = [
      ...line(b, [-4.86, 2.53, -0.66], [-1.02, 2.53, -0.66], 0.05, ['Aalto', 'Brandt', 'Fontaine', 'Koski', 'Hosking', 'Niemi'], K, { yaw: PI }),
      ...line(b, [-1.26, 2.53, -2.72], [-1.26, 2.53, -0.62], 0.03, ['Pelto', 'Laine', 'Enstrom'], K, { yaw: -PI / 2, from: 0.02, to: 0.86 }),
      ...line(b, [-4.8, 2.53, 3.95], [-1.05, 2.53, 0.15], 0.1, ['Kallio', 'Anttila', 'Dunn', 'Penhale', 'Kivela', 'Bertoldi', 'Hale'], F, {
        yaw: 0.8,
      }),
      ...line(b, [-0.62, 2.54, 3.7], [-0.62, 2.54, -0.6], 0.05, ['Grgurich', 'Mattson', 'Tervo', 'Lund', 'Oja'], 'hall', { yaw: PI / 2 }),
      stand('Peltier', -3.49, 0.755, -2.13, 0.16, K),
      stand('Loonsfoot', -3.22, 0.755, -2.2, -0.12, K),
      stand('Maki', -2.71, 0.494, -2.7, 0.1, K),
      stand('Virtanen', -2.76, 0.9, -3.87, -0.15, K, 0.95),
      stand('Halvorsen', -4.69, 0.612, -1.46, PI / 2 + 0.12, K),
      stand('Arsenault', -1.36, 0.0, -2.0, -PI / 2 - 0.3, K),
      stand('Harju', -4.36, 0.5, 1.5, PI / 2 + 0.1, F),
      stand('Aho', -4.34, 0.5, 1.86, PI / 2 - 0.06, F),
      stand('Heikkinen', -4.37, 0.5, 2.24, PI / 2 + 0.05, F),
      stand('Jokela', -1.25, 0.942, 0.19, -PI / 2, F),
      stand('Rossetti', -1.31, 0.342, 1.0, -PI / 2 - 0.2, F),
      stand('Toivonen', -4.6, 0.362, 3.32, PI / 2 + 0.15, F),
      stand('Rautio', 1.27, 0.204, 1.87, -0.1, 'hall'),
      stand('Cadotte', 1.26, 0.204 * 3, 1.26, 0.12, 'hall'),
      stand('Lindqvist', 1.62, 0.204 + 0.274, 1.55, -0.16, 'hall', 0.95),
      stand('Beaudry', 1.27, 0.204 * 5, 0.64, 0.05, 'hall'),
      stand('Whitlock', -4.56, 1.68, -0.72, PI / 2 - 0.2, K, 1.05),
    ];
  const forty = (w.obj.forty = new Forty(w, spots, {
    kitchen: { i: 6.5, r: 7, at: V(-2.9, 2.0, -1.35), pri: 1.3 },
    front: { i: 7, r: 7, at: V(-2.9, 2.0, 1.9) },
    hall: { i: 5, r: 6, at: V(0.2, 1.8, 1.2) },
  }));
  const blank: Blank = (w.obj.blank = new Blank(w, [-2.8, 0.754, -1.83], 0.06));
  w.obj.wave = wave(w, forty, blank);
  // ---- outside
  const o = outside(w, GY);
  w.obj.extra = {
    at: o.extra.at,
    /** one lamp more than there was this morning */
    show(on = true) {
      o.extra.show(on);
      curtain.lamp(on);
    },
    /** a little nearer, for the next time somebody looks */
    to: o.extra.to,
  };
  // ---- the sun in the room, and what floats in it
  /* what the walls throw back of it, until the lamps take over */
  const fill = [
    w.light(-2.9, 1.75, -3.2, '#ffe2bc', 9, 6.5, { tag: 'day' }),
    w.light(-3.1, 1.75, 2.9, '#ffe8cc', 8, 6.5, { tag: 'day' }),
    w.light(0.4, 1.9, 2.2, '#f4e4cc', 6, 6, { tag: 'day' }),
  ].map((l) => ({ l, i: l.i }));
  const du = motes(110, [4, 2.2, 3.8], { c: '#ffe2b0', size: 0.011, vel: [0.01, 0.012, 0.01], swirl: 0.3, op: 0.75 } as any);
  (du.material as any).uniforms.uCen.value.set(-2.9, 1.3, -2.2);
  w.scene.add(du);
  let now = -1,
    sky = -9;
  const e = w.env,
    col = (i: number, k: number) => {
      let n = 0;
      while (n < SKY.length - 2 && SKY[n + 1][0] < k) n++;
      const q = clamp((k - SKY[n][0]) / (SKY[n + 1][0] - SKY[n][0]), 0, 1);
      return typeof SKY[n][i] === 'number'
        ? (lerp(SKY[n][i] as number, SKY[n + 1][i] as number, q) as any)
        : '#' +
            C(SKY[n][i] as string)
              .lerp(C(SKY[n + 1][i] as string), q)
              .getHexString();
    };
  /** what time it is outside: 0 is five o'clock, .45 the last of the sun, 1 dark. Can be called every frame */
  const evening = (k: number) => {
    k = clamp(k, 0, 1);
    if (Math.abs(k - now) < 1e-4) return;
    now = k;
    w.obj.k = k;
    const sun = sunAt(k),
      down = smooth(0.42, 0.55, k),
      moon = smooth(0.66, 1, k);
    Object.assign(e.sky!, {
      top: col(1, k),
      mid: col(2, k),
      low: col(3, k),
      cloudCol: col(4, k),
      cloudLit: col(5, k),
      stars: smooth(0.7, 1, k) * 0.75,
      sun: k > 0.6 ? [0, -1, 0] : sun,
      sunCol:
        k > 0.6
          ? '#000000'
          : '#' +
            C('#ffd9a0')
              .lerp(C('#ff7a3a'), smooth(0.1, 0.5, k))
              .getHexString(),
    });
    e.fog.c = '#' + C(e.sky!.low).lerp(C(e.sky!.mid), 0.5).multiplyScalar(0.82).getHexString();
    e.hemi = { s: col(6, k), g: col(7, k), i: col(8, k) };
    e.sun = { c: col(9, k), i: k > 0.6 ? 0.7 * moon : (col(10, k) as number) * (1 - down), dir: sun };
    e.env = lerp(0.52, 0.36, smooth(0.3, 0.9, k));
    e.rim =
      '#' +
      C('#4a3a34')
        .lerp(C('#3a3a50'), smooth(0.4, 0.9, k))
        .getHexString();
    Object.assign(e.post, {
      exposure: lerp(1.04, 1.08, smooth(0.3, 0.9, k)),
      bloom: lerp(0.46, 0.52, k),
      shadow: '#' + C('#80808e').lerp(C('#747894'), k).getHexString(),
      high: '#' + C('#968670').lerp(C('#94846c'), k).getHexString(),
      vig: lerp(0.4, 0.48, k),
    });
    for (const f of fill) {
      f.l.i = Math.max(0.01, f.i * (1 - smooth(0.25, 0.62, k)));
      f.l.on = k < 0.62;
      f.l.c.set('#ffe2bc').lerp(C('#ff9a60'), smooth(0.15, 0.5, k));
    }
    if (!byHand) lampsOn(k > 0.5);
    o.dusk(k);
    curtain.day(1 - smooth(0.3, 0.75, k));
    du.visible = k < 0.5;
    const min = Math.round(4 + k * 118);
    clock(5 + Math.floor(min / 60), min % 60);
    clock2(5 + Math.floor(min / 60), min % 60);
    if (E.world !== w) return;
    applyEnv(w);
    E.pool.hemi.color.set(e.hemi.s);
    E.pool.hemi.groundColor.set(e.hemi.g);
    E.pool.hemi.intensity = e.hemi.i;
    E.pool.sun.color.set(e.sun.c);
    E.pool.sun.intensity = e.sun.i;
    w.scene.environmentIntensity = e.env;
    E.grade(e.post);
    const u = E.sky.u as any,
      q = e.sky!;
    if (Math.abs(k - sky) > 0.24 || (k === 1 && sky !== 1)) {
      /* the reflections are expensive to make again, so they follow in four steps */
      w.scene.environment = E.sky.set(q);
      sky = k;
    } else {
      u.uTop.value.set(q.top);
      u.uMid.value.set(q.mid);
      u.uLow.value.set(q.low);
      u.uGround.value.set(q.low);
      u.uCC.value.set(q.cloudCol);
      u.uCL.value.set(q.cloudLit);
      u.uStars.value = q.stars;
      u.uSun.value.fromArray(q.sun).normalize();
      u.uSunCol.value.set(q.sunCol);
    }
  };
  w.obj.evening = evening;
  let run: { a: number; b: number; t: number; d: number } | null = null;
  /** let the evening come by itself: up to k, in so many seconds */
  w.obj.dusk = (k: number, secs: number) => (run = { a: now, b: k, t: 0, d: secs });
  w.ups.push((dt) => {
    if (!run) return;
    run.t += dt;
    const q = clamp(run.t / run.d, 0, 1);
    evening(lerp(run.a, run.b, q));
    if (q === 1) run = null;
  });
  // ---- who sits where
  const m = (n: string, x: number, z: number, a: number, y = 0) => w.mark(n, x, z, a, y);
  m('dez', -2.75, -1.3, PI);
  m('marcus', -3.57, -2.7, 0);
  m('lorraine', -3.95, -2.55, -PI / 2 - 0.5);
  m('chairA', -3.6, -1.32, PI);
  m('chairB', -2.75, -1.3, PI);
  m('chairC', -3.57, -2.7, 0);
  m('stove', -4.0, -2.75, -PI / 2);
  m('sink', -3.1, -3.3, PI);
  m('sinkL', -2.5, -3.28, PI + 0.2);
  m('counter', -3.95, -3.3, PI);
  m('table', -1.98, -2.1, -PI / 2);
  m('tableE', -2.0, -1.5, -PI / 2 - 0.2);
  m('sew', -1.72, -1.02, PI / 2);
  m('card', -1.62, -1.62, PI / 2 + 0.25);
  m('photos', -1.75, -3.45, PI / 2);
  m('backdoor', -1.45, -3.6, PI);
  m('arch', -2.6, 0.0, PI);
  m('door', -1.55, -2.4, -PI / 2);
  m('hall', 0, 0.8, PI);
  m('phone', -0.28, -1.0, -PI / 2);
  m('frontin', 0.5, 3.2, PI);
  m('frontout', 0.6, 3.6, 0);
  m('coats', -0.12, 3.7, -PI / 2);
  m('stairs', 0.62, 2.4, 0.6);
  m('living', -2.4, 1.2, -PI / 2);
  m('board', -2.95, 2.72, 0);
  m('hifi', -1.55, 3.0, 0.1);
  m('sofa', -4.28, 2.65, PI / 2);
  m('plant', -3.7, 0.95, -PI / 2);
  w.obj.cam = CAM;
  w.obj.looks = { marcus: MARCUS, marcusOut: MARCUS_OUT, lorraine: LORRAINE };
  w.build();
  /* Glass lets the sun through, and it does not mirror the lamps: from the sink you count what is out there, not what is in here */
  const glass = mat(null, { rough: 0.04, metal: 0.2, transparent: true, opacity: 0.2, env: 2.2, key: 'iglass' }),
    clear = new THREE.MeshBasicMaterial({ color: '#8fa8b4', transparent: true, opacity: 0.07, depthWrite: false });
  w.scene.traverse((q: any) => {
    if (!q.isMesh) return;
    if (q.material?.transparent) q.castShadow = false;
    if (q.material === glass) q.material = clear;
  });
  w.disposables.push(clear);
  evening(v === 'dark' ? 1 : 0);
  if (v === 'dark') {
    forty.all(true, true);
    blank.bell();
    blank.lit(true, true);
    w.obj.extra.show(true);
  }
  return w;
}
/** camera places that work: from, look, fov */
export const CAM = {
  /** all of the table, from the arch: Dez's back, Marcus's face, the window behind him */
  table: { from: [-1.75, 1.62, -0.42], look: [-3.35, 0.98, -2.5], fov: 44 },
  /** from the window back into the room: Dez's face, the lanterns over the arch */
  window: { from: [-3.62, 1.5, -3.75], look: [-2.75, 1.02, -1.2], fov: 42 },
  /** low over the brown paper, for hands and wires */
  hands: { from: [-3.05, 1.2, -1.32], look: [-3.1, 0.78, -2.02], fov: 40 },
  /** the shelf over the machine */
  card: { from: [-1.95, 1.56, -1.85], look: [-1.08, 1.5, -1.24], fov: 30 },
  /** four generations and a back door */
  photos: { from: [-2.35, 1.62, -2.65], look: [-1.0, 1.62, -3.65], fov: 38 },
  /** over the taps, at what is there and what should not be */
  sink: { from: [-2.85, 1.52, -3.05], look: [-3.6, 1.72, -9], fov: 40 },
  /** the whole kitchen, from the door to the hall */
  wide: { from: [-1.1, 1.72, -2.62], look: [-3.6, 1.05, -1.7], fov: 62 },
  /** through the arch, for coming and going */
  arch: { from: [-2.35, 1.5, 1.9], look: [-2.95, 1.2, -2.4], fov: 42 },
} as Record<string, { from: number[]; look: number[]; fov: number }>;
/** the back door has a real pane in it: the last of the sun comes through it onto the photographs */
function backDoor(w: World) {
  const d = new N.Door(w, -1.45, 0, -4.2, 0, { w: 0.84, col: '#d8cfb8', glass: true, dir: 1 }),
    b = new Builder(),
    W = 0.84,
    T = 2.03;
  b.use(mat(null, { rough: 0.55, key: 'ipaint' }), '#3a6e6c');
  b.box(W / 2, 0, 0, W, 1.0, 0.04);
  b.box(W / 2, 1.86, 0, W, T - 1.86, 0.04);
  for (const x of [0.06, W - 0.06]) b.box(x, 1.0, 0, 0.12, 0.86, 0.04);
  b.box(W / 2, 1.42, 0, W - 0.24, 0.022, 0.03);
  b.box(W / 2, 1.0, 0, 0.022, 0.86, 0.03);
  b.col('#2f5a58');
  for (const s of [1, -1]) for (const u of [0.29, 0.71]) b.box(u * W, 0.16, s * 0.02, 0.27, 0.68, 0.008);
  b.use(mat(null, { rough: 0.04, metal: 0.2, transparent: true, opacity: 0.2, env: 2.2, key: 'iglass' }), '#9ab4c0');
  for (const s of [1, -1]) {
    b.push()
      .t(W / 2, 1.43, 0)
      .ry(s > 0 ? 0 : PI);
    b.pic(0, 0, 0.004, W - 0.22, 0.87);
    b.pop();
  }
  b.use(mat(null, { rough: 0.2, metal: 0.95 }), '#c9a85a');
  for (const s of [1, -1]) b.sphere(W * 0.92, 0.96, s * 0.055, 0.028, 0.028, 0.028, 10, 7);
  d.h.clear();
  const g = b.build();
  g.traverse((q: any) => {
    if (q.isMesh) q.matrixAutoUpdate = true;
  });
  d.h.add(g);
  return d;
}
/** two panels of cloth at a window of width W, standing at x, z and facing yaw */
function hung(b: Builder, x: number, z: number, yaw: number, W: number, y0 = 0.72, y1 = 2.26) {
  b.push().t(x, 0, z).ry(yaw);
  for (const s of [1, -1])
    b.surf(
      16,
      5,
      (u, v) => {
        const q = W * 0.27 * (1 - 0.2 * Math.sin(v * PI));
        return [s * (W / 2 + 0.13 - u * q), lerp(y1, y0, v), 0.026 * Math.sin(u * 25) * (0.5 + 0.5 * v)];
      },
      { us: 0.8, vs: 2.4, flip: s < 0 },
    );
  b.pop();
}
const hungWide = (b: Builder, x: number, z: number, W: number) => {
  b.push().t(0, 0, 0);
  hung(b, x, z, PI, W, 0.7, 2.26);
  b.pop();
};
/** the curtain over the sink. set(0) is open, set(1) is shut, and anything between is somebody's hand on it */
function sinkCurtain(w: World) {
  const m = clothMat(),
    b = new Builder();
  b.use(m, '#ffffff');
  /* made half open; it is stretched to the middle and flattened when it is drawn */
  b.surf(20, 8, (u, v) => [u * 0.4, lerp(2.26, 0.98, v), 0.034 * Math.sin(u * 34 + 0.5 * Math.sin(v * 5)) * (0.45 + 0.55 * v) * (0.4 + 0.6 * u)], {
    us: 1.0,
    vs: 2.0,
  });
  const geo = b.merged(),
    side = [1, -1].map((s) => {
      const q = new THREE.Mesh(geo, m);
      q.castShadow = q.receiveShadow = true;
      q.position.set(-3.1 - s * 0.8, 0, -4.03);
      q.scale.x = s;
      w.scene.add(q);
      return q;
    }),
    /* what the light of a lamp does to cloth from behind. It is only there when there is a lamp */
    spot = halo('#ffb868', 0.95, 0.75);
  spot.position.set(-3.16, 1.66, -4.0);
  spot.material.opacity = 0;
  spot.visible = false;
  w.scene.add(spot);
  let k = 0,
    lamp = false,
    warm = 1;
  const set = (q: number) => {
    k = clamp(q, 0, 1);
    side.forEach((g, i) => {
      g.scale.x = (i ? -1 : 1) * lerp(0.92, 2.04, k);
      g.scale.z = lerp(1.2, 0.85, k);
    });
    spot.visible = lamp && k > 0.8;
    spot.material.opacity = smooth(0.85, 1, k) * 0.5;
  };
  w.ups.push((_, t) => {
    /* the window behind it does not shut any better than the one next door */
    side.forEach((g, i) => (g.rotation.x = 0.006 * Math.sin(t * 0.7 + i * 2)));
    if (spot.visible) spot.material.opacity = smooth(0.85, 1, k) * 0.5 * (0.93 + 0.07 * Math.sin(t * 0.9));
  });
  set(0);
  void warm;
  return {
    set: (q?: number) => (q === undefined ? k : (set(q), q)),
    lamp(on: boolean) {
      lamp = on;
      set(k);
    },
    day(q: number) {
      warm = q;
    },
  };
}
/** the current goes round the house: from the table outwards, one after the other. Resolves by itself; `secs` is how long it takes */
function wave(w: World, f: Forty, blank: Blank) {
  let run: { t: number; d: number; on: boolean; todo: { n: string; at: number }[]; done?: () => void } | null = null;
  w.ups.push((dt) => {
    if (!run) return;
    run.t += dt;
    while (run.todo.length && run.todo[0].at * run.d <= run.t) {
      const q = run.todo.shift()!;
      if (q.n === '*') blank.lit(run.on);
      else f.on(q.n, run.on);
    }
    if (!run.todo.length) {
      const d = run.done;
      run = null;
      d?.();
    }
  });
  return (secs = 3, on = true, done?: () => void) => {
    const o = V(-2.8, 0.9, -1.83),
      L = f.names.filter((n) => n !== 'Whitlock').map((n) => ({ n, q: f.at[n].distanceTo(o) }));
    L.push({ n: '*', q: 0 });
    L.sort((a, b) => a.q - b.q);
    const far = L[L.length - 1].q || 1;
    run = { t: 0, d: secs, on, done, todo: L.map(({ n, q }) => ({ n, at: q / far })) };
  };
}
