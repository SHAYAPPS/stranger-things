// Main Street from curb to roof: lamps, meters, poles full of paper, what stands in front of the shops, the banner, the cars, and the alley behind.
import { timber } from '../../kit/shade';
import * as THREE from 'three';
import { mat } from '../../gfx/materials';
import * as X from '../../kit/ext';
import { parkedCar, type CarKind } from '../../kit/cars';
import { cut, cutOf, fit, F, lantern, stick, type Cut } from '../../kit/signs';
import {
  aboard,
  bannerCut,
  bicycle,
  bikeRack,
  blinker,
  bottles,
  chalk,
  crate,
  ladder,
  meter,
  newsbox,
  notices,
  noticeboard,
  oldGlory,
  plate,
  postbox,
  postClock,
  price,
  shade,
  small,
  soda,
  springHorse,
  stand,
  townFlag,
} from '../../kit/street';
import { mainStreet, type Front } from '../shops/index';
import { FRONT } from '../shops/shell';
import { clock, LAMPS, type Town } from './plan';
import { lamps } from './lamps';
import { posters } from './posters';
import type { LightDef } from '../../core/world';
import { damp, lerp, PI, rng, V } from '../../core/util';
const paint = () => mat(null, { rough: 0.62, key: 'wpaint' });
const iron = () => mat('metal', { rough: 0.7 });
export function street(T: Town) {
  const { w, L, v, day } = T;
  const fronts = mainStreet(w, v, day);
  /* the picture house has solid walls on both sides of its doors */
  for (const s of [1, -1]) w.phys.box(-7 + s * 7.6, -20.7, 6.8, 1, -1, 10);
  for (const f of fronts) {
    const z = FRONT[f.side];
    L.add(f.id, 'shop', f.lights, V(f.x, 2.4, z + f.side * 0.6), { gap: 0.3 });
    if (f.door && !f.open) w.mark(f.id + '.door', f.door.x, f.door.z, f.side > 0 ? PI : 0, 0.14);
  }
  w.mark('vfw.door', ...pick(w.marks['vets.door']));
  w.mark('hall.door', 56, -18.4, PI, 0.14).mark('vista.door', -7.8, -18.6, PI, 0.14);
  roofs(T, fronts);
  lamps(T);
  const poles = curb(T);
  shopside(T);
  alley(T, fronts);
  overhead(T);
  parked(T);
  w.obj.fronts = fronts;
  posters(T, fronts, poles);
}
const pick = (m: [number, number, number, number]): [number, number, number, number] => [m[0], m[2], m[3], m[1]];

// ---------------------------------------------------------------- along the curbs
function curb(T: Town): [number, number, number][] {
  const { w, b, L, on, v, day } = T;
  /* meters on the hill side. Somebody has knitted for one of them; one is always out */
  let i = 0;
  for (let x = -56; x < 74; x += 6.4) {
    i++;
    if (x > -18 && x < 4) continue;
    if (x > 47 && x < 65) continue;
    meter(b, x - 0.35, 0.14, -17.02, PI, { sock: i === 6, late: i % 5 === 3 });
    if (i === 6) w.obj.sock = V(x - 0.35, 1.45, -17.02);
  }
  i = 0;
  LAMPS.slice(1).forEach((x, k) => meter(b, x - 7.1, 0.14, -6.98, 0, { late: k === 3 }));
  /* three poles, each with everything that has happened in town since August on it */
  const P = [
    [-39.2, -7.0],
    [2.4, -17.05],
    [61.4, -7.0],
  ].map(([x, z], k) => {
    const p = X.pole(w, x, z, PI / 2, 9);
    notices(b, x, 0.14, z, 0.14, 11 + k * 5, { yaw: z < -12 ? 0 : PI, n: 5 });
    w.mark('pole' + (k + 1), x + 0.2, z + (z < -12 ? -0.75 : 0.75), z < -12 ? 0 : PI, 0.14);
    return p;
  });
  X.wires(w, P[0], P[1], 0.9);
  X.wires(w, P[1], P[2], 0.9);
  X.hydrant(b, 20, 0.14, -16.95);
  /* where the bus stops, when it does */
  const stop = cut('busstop', 190, 250, (g, a, h) => {
    g.fillStyle = '#2f5a4a';
    g.fillRect(0, 0, a, h);
    g.fillStyle = '#f0e6cc';
    g.fillRect(9, 9, a - 18, 104);
    fit(g, 'Weekdays', a / 2, 142, a * 0.8, 32, F.ov, 700);
    fit(g, '4:05', a / 2, 178, a * 0.8, 40, F.ov, 800);
    fit(g, 'or when it gets here', a / 2, 220, a * 0.86, 22, F.mk);
    g.fillStyle = '#23302c';
    fit(g, 'Bus', a / 2, 64, a * 0.7, 84, F.ov, 800);
  });
  b.use(iron(), '#8a908c').cyl(27.9, 0.14, -17.1, 0.032, 0.028, 2.45, 6, { solid: { nocam: true } });
  small(b, () => {
    for (const s of [1, -1]) {
      b.push()
        .t(27.9, 2.26, -17.1)
        .ry((s * PI) / 2);
      stick(b, stop, 0, 0, 0.034, 0.42, 0.55);
      b.pop();
    }
  });
  w.mark('busstop', 27.2, -17.8, 0, 0.14);
  /* two rooms over shops where somebody has time */
  if (T.sun) for (const [x, z, yaw] of [[20.88, -20.189, 0], [-5.4, -3.811, PI]]) (w.obj.curtains ||= []).push({ p: V(x, 5.365, z), yaw, W: 1.05, H: 1.75 }); // prettier-ignore
  for (const [k, x] of [-47, -13, 29, 51].entries()) {
    X.bench(b, x, 0.14, -18.6, 0);
    w.mark('bench' + (k + 1), x, -17.9, PI, 0.14)
      .mark(`bench${k + 1}.a`, x - 0.42, -18.5, 0, 0.14)
      .mark(`bench${k + 1}.b`, x + 0.42, -18.5, 0, 0.14);
  }
  for (const x of [-50, 26.4, 48.6]) X.bin(b, x, 0.14, -19.7);
  X.bin(b, -9.9, 0.14, -7.0);
  /* the clock Armand Peltier winds on Mondays */
  const c = postClock(w, -20.9, 0.14, -17.1, clock(v, day), on);
  L.add('clock', 'place', [c], V(-20.9, 3.3, -17.1));
  w.obj.clock = V(-20.9, 3.3, -17.1);
  /* the only traffic light. It has been blinking since the mill closed */
  const f = blinker(w, 80.6, 5.0, -12, v !== 'final');
  L.add('blinker', 'place', [f], V(80.6, 5.2, -12));
  b.use(timber(), '#6a5a4a');
  for (const z of [-20.9, -3.1]) b.cyl(80.6, 0, z, 0.13, 0.1, 6.6, 8, { solid: { nocam: true } });
  small(b, () => {
    b.use(mat(null, { rough: 0.8, key: 'wire' }), '#0c0d0e');
    b.tube([[80.6, 6.4, -20.9], [80.6, 5.95, -16], [80.6, 5.72, -12], [80.6, 5.95, -8], [80.6, 6.4, -3.1]], 0.014, 4, false); // prettier-ignore
  });
  /* street names on the corners */
  for (const [x, z, a, c2] of [
    [-62.4, -16.9, 'Main', 'Third'],
    [80.2, -7.1, 'Main', 'School'],
    [-62.4, 36.2, 'Shoreline', 'Third'],
    [80.4, 36.2, 'Shoreline', 'School'],
  ] as [number, number, string, string][]) {
    b.use(iron(), '#8a908c').cyl(x, 0, z, 0.035, 0.03, 2.72, 6, { solid: { nocam: true } });
    for (const [t, yaw, y] of [
      [a, 0, 2.5],
      [c2, PI / 2, 2.72],
    ] as [string, number, number][])
      for (const s of [0, PI]) {
        b.push()
          .t(x, y, z)
          .ry(yaw + s);
        stick(b, name(t), 0, 0, 0.012, 0.78, 0.17);
        b.pop();
      }
  }
  /* where his face goes: looking along the sidewalk, so that whoever walks there meets it */
  return [
    [-39.2, -7.0, -1.265],
    [2.4, -17.05, 1.876],
    [61.4, -7.0, -1.265],
  ];
}
const name = (t: string) =>
  cut('st' + t, 200, 44, (g, a, h) => {
    g.fillStyle = '#1d5a40';
    g.fillRect(0, 0, a, h);
    g.fillStyle = '#eef3ea';
    fit(g, t + (t === 'Shoreline' ? ' Rd' : ' St'), a / 2, h / 2 + 2, a * 0.9, 32, F.ov, 800);
  });
/** what the electric company hangs on a wall */
function wattmeter(T: Town, x: number, z: number, yaw: number, n: number) {
  const { w, b } = T;
  b.push().t(x, 0.14, z).ry(yaw);
  b.use(paint(), '#8f9894').box(0, 1.2, 0.05, 0.26, 0.44, 0.1, { r: 0.01 });
  b.use(iron(), '#6a706c');
  b.bar(0, 1.64, 0.05, 0, 3.6, 0.05, 0.022, 5);
  b.bar(0, 0, 0.05, 0, 1.2, 0.05, 0.022, 5);
  b.push()
    .t(0, 1.47, 0.1)
    .rx(PI / 2);
  b.use(mat(null, { rough: 0.05, metal: 0.4, env: 1.6, key: 'glassdark' }), '#2a3230').cyl(0, 0, 0, 0.1, 0.085, 0.09, 14);
  b.pop();
  small(b, () =>
    stick(
      b,
      cut('watt', 80, 80, (g, a) => {
        g.fillStyle = '#ece8da';
        g.beginPath();
        g.arc(a / 2, a / 2, a / 2 - 2, 0, 7);
        g.fill();
        g.fillStyle = '#20262a';
        for (let i = 0; i < 4; i++) {
          g.beginPath();
          g.arc(14 + i * 17, 34, 7, 0, 7);
          g.stroke();
          g.fillRect(13 + i * 17, 28, 2, 7);
        }
        g.fillRect(10, 52, 60, 5);
        fit(g, 'kWh', a / 2, 66, 30, 13, F.ov, 800);
      }),
      0,
      1.47,
      0.193,
      0.15,
      0.15,
    ),
  );
  const p = b.world(0, 0, 1);
  w.mark('meter' + n, p.x, p.z, yaw + PI, 0.14);
  (w.obj.meters ||= []).push(b.world(0, 1.47, 0.2));
  b.pop();
}

// ---------------------------------------------------------------- in front of the shops
function shopside(T: Town) {
  const { w, b, on, fest, day, v, L } = T,
    y = 0.14,
    N = -20.2,
    S = -3.8;
  /* today's paper, by the door of the people who made it */
  newsbox(w, 15.0, y, N + 0.5, 0, day);
  w.mark('newsbox', 15.0, -18.7, PI, y);
  /* it hums. Lime, mostly */
  const m = soda(w, -9.7, y, S - 0.42, PI, on || T.sun || v === 'dusk');
  L.add('soda', 'place', [m], w.obj.soda);
  w.mark('soda', -9.7, -5.4, 0, y);
  postbox(w, 26.3, y, -17.2, PI);
  w.mark('postbox', 26.3, -18.3, 0, y);
  /* a horse on a spring, outside the five and dime */
  springHorse(w, 41.0, y, N + 0.75, PI / 2 - 0.2);
  w.mark('horse', 41.0, -18.2, PI, y);
  /* the telephone, in the slot between the clocks and the pictures */
  b.use(mat('concrete'), '#e4ded0').box(-19.1, -0.3, -20.9, 2.2, 0.44, 1.5);
  w.phys.box(-19.1, -20.9, 2.2, 1.5, -1, y, 0, { nocam: true });
  X.booth(w, -19.1, -20.75, 0, on, y);
  w.obj.phonemain = w.obj.phone;
  w.mark('phone', -19.1, -19.4, PI, y);
  wattmeter(T, -20.55, N + 0.02, 0, 1);
  wattmeter(T, -40.0, N + 0.02, 0, 2);
  wattmeter(T, -49.3, N + 0.02, 0, 3);
  wattmeter(T, -49.2, S + 0.45, PI, 4);
  w.mark('meter4', -49.4, -4.6, 0, y);
  if (!fest) {
    /* Kivela's: this year's pumpkins, next month's shovels */
    crate(b, -47.6, y, N + 0.46, 0, 'squash', 3);
    [
      [-46.9, 0.24, 0.55],
      [-46.45, 0.18, 0.42],
      [-46.6, 0.15, 0.95],
    ].forEach(([x, r, d]) => X.pumpkin(b, x, y, N + d, r));
    small(b, () => price(b, 'Pumpkins|50¢ and up', -47.6, y + 0.66, N + 0.3, 0.44, 0.24));
    /* apples, and a box that trusts you */
    stand(b, 11.6, y, -19.75, 0, ['apples', 'squash', 'apples'], 'Honest box|apples 5 for $1');
    w.mark('stand', 11.6, -18.5, PI, y);
    w.obj.honestbox = V(11.6, 0.9, -19.4);
    aboard(b, 20.3, y, S - 1.05, PI + 0.25, 'Bay Bakery|pasties|yes, still');
    aboard(b, -38.2, y, N + 1.0, 0.2, 'Pie|today:|pie', '#3a2a22');
  }
  /* children have been here */
  chalk(b, 'names', -60.2, y, -18.9, 1.3);
  if (!fest) {
    chalk(b, 'horse', -58.6, y, -18.4, 1.2, 0.12);
    chalk(b, day === 'mon' ? 'moth' : 'sun', -60.3, y, -17.7, 1.15, -0.1);
  }
  chalk(b, 'hopscotch', 58.4, y, -5.2, 0.95, PI / 2);
  w.mark('chalk', -60, -17.6, PI / 2, y);
  /* bicycles outside the arcade, thrown rather than parked */
  bikeRack(b, 30.4, y, N + 0.5, 0, 4);
  if (T.sun || v === 'dusk') {
    bicycle(b, 30.1, y, N + 0.55, 0.05, '#a8342c');
    bicycle(b, 38.6, y, N + 0.34, PI / 2, '#3f6a8a', { lean: 0.22 });
    if (day !== 'wed') bicycle(b, 37.6, y, -18.9, 0.9, '#d8a83a', { down: true, kid: true });
  }
  /* something to sit on: a chair from the bakery, a crate from the hobby shop */
  b.push()
    .t(22, y, S - 0.55)
    .ry(PI);
  b.use(timber(), '#a88a5c');
  b.box(0, 0.43, 0, 0.4, 0.035, 0.38);
  for (const s of [1, -1]) {
    b.box(s * 0.17, 0, 0.16, 0.035, 0.44, 0.035);
    b.box(s * 0.17, 0, -0.17, 0.035, 0.9, 0.035);
  }
  for (const q of [0.62, 0.8]) b.box(0, q, -0.17, 0.36, 0.06, 0.02);
  b.pop();
  b.use(timber(), '#b8946a').box(14, y, S - 0.55, 0.62, 0.42, 0.4);
  small(b, () => {
    b.push()
      .t(14, y, S - 0.754)
      .ry(PI);
    stick(b, cut('hobbybox', 150, 90, (g, a, h) => {
      g.fillStyle = 'rgba(50,34,20,.9)';
      fit(g, 'Balsa', a / 2, 34, a * 0.8, 40, F.cp, 700);
      fit(g, 'this side up. or not', a / 2, 70, a * 0.9, 15, F.cp, 700);
    }), 0, 0.21, 0, 0.5, 0.3); // prettier-ignore
    b.pop();
  });
  w.mark('bakery.step', 22, -4.45, PI, y).mark('hobby.step', 14, -4.45, PI, y);
  w.mark('marquee', -7, -17.2, 0, y);
  /* a goal of pipe and fishing net. On Saturdays it stands in the way */
  b.push();
  if (day === 'sat') b.t(-60.3, y, 3.2).ry(PI);
  else b.t(-58.85, y, 1.6).ry(-PI / 2);
  b.use(paint(), '#c8402c');
  for (const s of [1, -1]) {
    b.bar(s * 0.85, 0, 0, s * 0.85, 1.15, 0, 0.03, 6);
    b.tube([[s * 0.85, 1.15, 0], [s * 0.85, 1.0, -0.3], [s * 0.85, 0.02, -0.5]], 0.02, 5); // prettier-ignore
  }
  b.bar(-0.85, 1.15, 0, 0.85, 1.15, 0, 0.03, 6);
  b.bar(-0.85, 0.02, -0.5, 0.85, 0.02, -0.5, 0.02, 5);
  b.use(mat('fabric', { side: THREE.DoubleSide, rough: 1, transparent: true, opacity: 0.55, key: 'net' }), '#c8c4b4');
  b.quad([-0.85, 0.02, -0.5], [0.85, 0.02, -0.5], [0.85, 1.13, -0.02], [-0.85, 1.13, -0.02]);
  b.solid(0, 0, -0.25, 1.7, 1.1, 0.5, { nocam: true });
  b.pop();
  w.mark('bank.side', -59.6, -2, -PI / 2, 0);
  /* the cork board in front of the town hall */
  noticeboard(w, 66.4, 0.14, -19.4, 0);
  w.mark('noticeboard', 66.4, -18.2, PI, y);
}

// ---------------------------------------------------------------- over the street
function overhead(T: Town) {
  const { w, b, cl, day, v } = T,
    X0 = 18.9,
    c = bannerCut('Lantern Night', 'Friday, October 24 · till the last lamp'),
    sub = (u0: number, u1: number): Cut => ({ ...c, u0: lerp(c.u0, c.u1, u0), u1: lerp(c.u0, c.u1, u1) }),
    H = 1.2;
  /* hooks on both sides, a rope, and a banner that is either up, or being put up, or coming down */
  const half = (v === 'day' && (day === 'mon' || day === 'sat')) || (v === 'dusk' && day === 'mon'),
    up = !half && !(v === 'late' || v === 'final');
  const zN = -19.9,
    zS = -4.1,
    rope = (a: number[], q: number[], s = 0.25) =>
      b.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => [lerp(a[0], q[0], t), lerp(a[1], q[1], t) - s * 4 * t * (1 - t), lerp(a[2], q[2], t)]), 0.014, 4, false); // prettier-ignore
  b.use(iron(), '#3a3f3e');
  for (const z of [N0, S0]) b.box(X0, 6.9, z, 0.1, 0.1, 0.3);
  small(b, () => {
    b.use(mat(null, { rough: 0.9, key: 'rope' }), '#b8a684');
    if (up || half) rope([X0, 6.95, zN], [X0, 6.95, zS], 0.32);
    if (up) {
      rope([X0, 5.75, zN], [X0, 5.45, -17.2], 0.05);
      rope([X0, 5.45, -6.8], [X0, 5.75, zS], 0.05);
    }
  });
  const sagY = (z: number) => {
    const t = (z - zN) / (zS - zN);
    return 6.95 - 0.32 * 4 * t * (1 - t);
  };
  if (up) {
    const z0 = -17.2,
      z1 = -6.8;
    /* two layers, back to back: it can be read from both ends of the street */
    for (const s of [1, -1]) {
      const a = s > 0 ? z1 : z0,
        q = s > 0 ? z0 : z1,
        x = X0 + s * 0.012;
      cl.add([V(x, sagY(a) - H, a), V(x, sagY(q) - H, q), V(x, sagY(q), q), V(x, sagY(a), a)], c, { nu: 16, nv: 4, free: (_, k) => 0.11 * (1 - k) });
    }
  } else if (half) {
    /* one half is up. The other has thought better of it */
    for (const s of [1, -1]) {
      const x = X0 + s * 0.012,
        m = -12.4,
        z0 = -17.2,
        k = s > 0 ? [0, 0.5, 0.5, 1] : [0.5, 1, 0, 0.5];
      /* from the west you see its text run towards the lake, from the east towards the hill: only one end can be the finished one */
      const A = V(x, sagY(z0) - H, z0),
        B = V(x, sagY(m) - H, m),
        C = V(x, sagY(m), m),
        D = V(x, sagY(z0), z0),
        E = V(x + 0.1, 2.95, -8.5),
        Q = V(x + 0.1, 3.25, -7.35);
      if (s > 0) {
        cl.add([B, A, D, C], sub(k[0] + 0.5, 1), { nu: 9, nv: 4, free: (_, q) => 0.1 * (1 - q) });
        cl.add([E, B, C, Q], sub(0, 0.5), { nu: 9, nv: 4, free: (u, q) => 0.14 * (1 - u) + 0.08 * (1 - q), sag: 0.12 });
      } else {
        cl.add([A, B, C, D], sub(0, 0.5), { nu: 9, nv: 4, free: (_, q) => 0.1 * (1 - q) });
        cl.add([B, E, Q, C], sub(0.5, 1), { nu: 9, nv: 4, free: (u, q) => 0.14 * u + 0.08 * (1 - q), sag: 0.12 });
      }
    }
    ladder(b, X0 - 0.75, 0.14, S0 - 1.35, 0, 6.3, 0.2);
    w.mark('ladder', X0 - 0.75, S0 - 2.0, 0, 0.14);
    w.obj.ladder = V(X0 - 0.75, 3.6, S0 - 0.75);
    /* lanterns still in their box */
    b.use(mat('kraft'), '#d8b88c').box(X0 + 0.5, 0.14, S0 - 1.2, 0.6, 0.42, 0.5);
    const lt = cutOf(lantern());
    for (const [k, col] of ['#ff9a4a', '#ffd23a', '#e8502c'].entries()) {
      b.push().t(X0 + 0.34 + k * 0.17, 0.62 + (k % 2) * 0.05, S0 - 1.2 + (k % 2) * 0.12);
      for (let q = 0; q < 6; q++) {
        b.push().ry((q * PI) / 3);
        stick(b, lt, 0, 0, 0.09, 0.105, 0.2, col);
        b.pop();
      }
      b.pop();
    }
  }
}
/** at the town hall, at the school, at the veterans', at the mayor's. Down at sunset */
export function flags(T: Town) {
  const { w, b, cl, v } = T;
  b.use(paint(), '#e8e6de').cyl(63.6, 0.14, -19.7, 0.055, 0.035, 8.2, 8, { solid: { nocam: true } });
  b.col('#d8b04a').sphere(63.6, 8.42, -19.7, 0.09, 0.09, 0.09, 8, 6);
  if (v === 'late' || v === 'final' || v === 'night') return;
  cl.flag(V(63.64, 8.2, -19.7), PI / 2 - 0.35, 2.0, 1.05, oldGlory());
  cl.flag(V(63.64, 7.0, -19.7), PI / 2 - 0.3, 1.35, 0.86, townFlag());
  if (w.obj.schoolflag) cl.flag(w.obj.schoolflag, PI / 2 - 0.2, 1.9, 1.0, oldGlory());
  if (w.obj.haleflag) cl.flag(w.obj.haleflag, PI / 2 - 0.4, 1.4, 0.74, oldGlory());
  b.use(timber(), '#c8b48c').bar(48.6, 2.95, S - 0.02, 48.6, 3.75, S - 1.3, 0.02, 5);
  cl.flag(V(48.6, 3.72, S - 1.25), PI / 2 - 0.5, 1.25, 0.66, oldGlory());
}
const S = -3.8,
  N0 = -20.1,
  S0 = -3.9;

// ---------------------------------------------------------------- roofs and backs: this is what the hill sees
function roofs(T: Town, fronts: Front[]) {
  const { w, b } = T,
    r = rng(77),
    smoke: THREE.Vector3[] = (w.obj.chimneys ||= []),
    cast = b.cast;
  /* up here nobody is near enough to see a shadow */
  b.cast = false;
  for (const f of fronts) {
    if (!f.W) continue;
    const s = f.side,
      z0 = FRONT[s],
      D = f.D,
      H = f.H + 0.14,
      zc = z0 - s * (D / 2);
    b.push().t(f.x, 0, zc);
    b.use(mat('concrete'), r.pick(['#6a665e', '#5e5a54', '#746e62'])).box(0, H - 0.02, 0, f.W - 0.3, 0.05, D - 0.3);
    b.use(mat('brick'), '#c8b0a0');
    for (const q of [1, -1]) b.box(q * (f.W / 2 - 0.12), H, 0, 0.24, 0.34, D);
    b.box(0, H, -s * (D / 2 - 0.12), f.W, 0.34, 0.24);
    /* a chimney for each, a vent, a box that hums, sometimes a chair */
    const cx = r.s() * (f.W / 2 - 0.9),
      cz = -s * r.r(0.4, D / 2 - 1.2);
    b.box(cx, H, cz, 0.7, 1.35, 0.6);
    b.use(mat('concrete'), '#b8b0a0').box(cx, H + 1.35, cz, 0.84, 0.12, 0.74);
    b.use(iron(), '#4a4e4c').cyl(cx, H + 1.45, cz, 0.12, 0.12, 0.3, 8);
    smoke.push(b.world(cx, H + 1.85, cz));
    b.use(iron(), '#8a908c');
    b.cyl(-cx * 0.6, H, s * r.r(0.5, D / 2 - 2), 0.16, 0.16, 0.55, 8);
    b.cyl(-cx * 0.6 + 0.9, H, -s * 1.4, 0.1, 0.1, 0.75, 8);
    if (r() < 0.55) b.use(paint(), '#a8b0aa').box(-cx * 0.4, H + 0.05, s * 0.6, 1.3, 0.9, 1.0, { r: 0.02 });
    if (f.id === 'bakery') {
      /* a skylight: he starts at three */
      b.use(iron(), '#5a625e').prism([[-0.9, H], [0.9, H], [0, H + 0.55]], -1.2, 1.2); // prettier-ignore
    }
    if (f.id === 'soundbarn' || f.id === 'current') {
      b.use(iron(), '#9aa09c').cyl(cx * 0.2, H, 0, 0.03, 0.02, 4.4, 6);
      for (const q of [2.8, 3.4, 4.0]) b.bar(cx * 0.2 - 0.7 + (q - 2.8) * 0.3, H + q, 0, cx * 0.2 + 0.7 - (q - 2.8) * 0.3, H + q, 0, 0.012, 4);
    }
    b.pop();
  }
  /* the three that are built elsewhere get their tar and gravel here */
  for (const [x, W, D, H] of [
    [34, 11.6, 13, 6.58],
    [-7, 22, 12, 9.86],
    [56, 18, 12, 8.26],
  ]) {
    const zc = FRONT[1] - D / 2 - (x === -7 ? 1 : 0);
    b.push().t(x, 0, zc);
    b.use(mat('concrete'), '#6a665e').box(0, H - 0.04, 0, W - 0.4, 0.06, D - 0.4);
    b.use(mat('brick'), x === 56 ? '#e0d4b8' : '#c8a090');
    for (const q of [1, -1]) b.box(q * (W / 2 - 0.14), H - 0.02, 0, 0.28, 0.42, D);
    b.box(0, H - 0.02, -D / 2 + 0.14, W, 0.42, 0.28);
    b.use(paint(), '#a8b0aa').box(W * 0.2, H + 0.02, -1.2, 1.7, 1.1, 1.3, { r: 0.02 });
    b.use(iron(), '#7c827e');
    b.cyl(-W * 0.18, H, 1.4, 0.34, 0.34, 0.5, 12).cyl(-W * 0.18, H + 0.5, 1.4, 0.46, 0.3, 0.2, 12);
    b.cyl(W * 0.08, H, -3.2, 0.12, 0.12, 0.8, 8).cyl(-W * 0.32, H, -2.6, 0.12, 0.12, 0.6, 8);
    /* a hut over the stairs */
    if (x !== 34) {
      b.use(mat('board'), '#7a7468').box(-W * 0.36, H, -D * 0.16, 1.9, 2.1, 1.6);
      b.use(mat('shingle'), '#4a4844').box(-W * 0.36, H + 2.1, -D * 0.16, 2.1, 0.1, 1.8);
    }
    b.pop();
  }
  /* the whole back wall of the Vista. Somebody painted it when there was a road behind the town */
  const wall = cut('wall', 700, 268, (g, W, H) => {
    g.fillStyle = '#6f9a72';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#e9e2be';
    g.fillRect(14, 12, W - 28, H - 24);
    g.fillStyle = '#6f9a72';
    g.fillRect(20, 18, W - 40, H - 36);
    g.save();
    g.translate(W * 0.36, H * 0.46);
    g.rotate(-0.05);
    g.fillStyle = '#f1ebcc';
    fit(g, 'Muskeg', 0, 0, W * 0.6, 150, F.cap);
    g.restore();
    g.fillStyle = '#f1ebcc';
    fit(g, 'lime. mostly.', W * 0.37, H * 0.8, W * 0.4, 44, F.mk);
    g.textAlign = 'center';
    fit(g, 'SOLD', W * 0.82, H * 0.24, 130, 34, F.ov, 800);
    fit(g, 'WHERE THE', W * 0.82, H * 0.4, 150, 28, F.ov, 800);
    fit(g, 'LIGHT', W * 0.82, H * 0.57, 160, 52, F.cap);
    fit(g, 'IS ON', W * 0.82, H * 0.76, 150, 40, F.ov, 800);
    /* thirty winters: it comes off brick by brick */
    g.globalCompositeOperation = 'destination-out';
    const q = rng(41);
    for (let i = 0; i < 1500; i++) {
      const y = Math.floor(q() * 34) * 8,
        x = Math.floor(q() * 40) * 18 + (y % 16 ? 9 : 0),
        edge = Math.min(x, W - x, y * 1.6, (H - y) * 1.1) / 90;
      if (q() < edge * 0.55) continue;
      g.fillStyle = `rgba(0,0,0,${q.r(0.5, 1)})`;
      g.fillRect(x, y, 17, 7);
    }
    for (let i = 0; i < 60; i++) {
      /* and in streaks under the roof */
      g.fillStyle = 'rgba(0,0,0,.8)';
      g.fillRect(q() * W, 0, q.r(1, 4), q.r(10, 90));
    }
    g.globalCompositeOperation = 'source-over';
  });
  b.push()
    .t(-7, 0, FRONT[1] - 13.012)
    .ry(PI);
  stick(b, wall, 0.4, 5.7, 0, 15.4, 5.9, '#cfc8bc');
  muskeg(T, wall);
  b.pop();
  b.cast = cast;
}
/**
 * Four lamps on arms over the painted wall. The company that paid for them is gone, and they have been dark for thirty winters.
 * On the last night they are on the switchboard with everything else (`muskeg`)
 */
function muskeg(T: Town, wall: Cut) {
  const { w, b, G, L, fin } = T,
    X4 = [-5.4, -1.5, 2.3, 6.2],
    y = 9.0,
    out = 1.25;
  b.use(iron(), '#3a4440');
  for (const x of X4) {
    b.tube([[x, y - 0.1, 0], [x, y + 0.32, 0.18], [x, y + 0.42, 0.6], [x, y + 0.3, out - 0.1], [x, y + 0.1, out]], 0.025, 5, false); // prettier-ignore
    b.push()
      .t(x, y - 0.06, out)
      .rx(0.45);
    b.lathe(0, 0, 0, [[0.3, -0.02], [0.27, 0.05], [0.12, 0.13], [0.05, 0.2], [0.001, 0.21]], 10); // prettier-ignore
    b.pop();
  }
  if (!fin) return;
  const lamps = X4.map((x, i) => {
    /* one real light for all four, in the middle; the others are painted */
    const l =
      i === 1
        ? w.light(0.4, y - 1.6, 3.2, '#ffd6a0', 60, 15, { tag: 'sign', noPool: true })
        : w.light(x, y, out, '#ffd6a0', 0.01, 1, { tag: 'sign', noPool: true });
    l.on = false;
    b.push()
      .t(x, y - 0.06, out)
      .rx(0.45);
    G.panel(l, b, '#ffe0b0', 6, (q) => q.sphere(0, -0.02, 0, 0.09, 0.1, 0.09, 8, 5), { off: 0.03 });
    b.pop();
    const p = b.world(x, y - 0.1, out);
    G.honest(l, p, { size: 2.2, c: '#ffcf90', o: 0.8 });
    /* what it throws on the paint: its own quarter of the picture, brightest at the top */
    const u0 = i / 4,
      W = 15.4 / 4,
      x0 = 0.4 - 7.7 + i * W,
      N = 5;
    for (let k = 0; k < N; k++) {
      const v0 = 1 - (k + 1) / N,
        v1 = 1 - k / N,
        Y = (v: number) => 5.7 - 2.95 + 5.9 * v;
      G.panel(l, b, '#fff0d4', [0.95, 0.8, 0.6, 0.42, 0.28][k], (q) => q.quad([x0, Y(v0), 0.03], [x0 + W, Y(v0), 0.03], [x0 + W, Y(v1), 0.03], [x0, Y(v1), 0.03], [u0, v0, u0 + 0.25, v0, u0 + 0.25, v1, u0, v1]), { cut: wall, add: true }); // prettier-ignore
    }
    return l;
  });
  L.add('muskeg', 'place', lamps, b.world(0.4, 5.7, 0.5), { gap: 0.8, also: ['wall'] });
}
function alley(T: Town, fronts: Front[]) {
  const { w, b, on, day, G, L } = T;
  const at = (id: string) => fronts.find((f) => f.id === id)!;
  /* the lake side, towards the alley */
  for (const [id, side, nm, lamp] of [
    ['bank', -1, '', 0],
    ['roses', 1, '', 1],
    ['soundbarn', 1, 'Feed & Seed', 0],
    ['cleaners', -1, '', 1],
    ['lanes', -1, 'Marrow Lanes', 1],
    ['barber', 1, '', 0],
    ['reel', -1, '', 1],
    ['hobby', -1, 'Ice', 0],
    ['bakery', 1, 'Bay Bakery', 1],
    ['dentist', 1, '', 0],
    ['loan', -1, '', 1],
    ['vets', -1, '', 1],
  ] as [string, 1 | -1, string, number][]) {
    const f = at(id);
    X.back(w, f.x, FRONT[-1] + f.D, 0, f.W, {
      seed: f.x + 90,
      side,
      name: nm || undefined,
      lamp: !!lamp,
      on,
      crates: id === 'bank' ? 0 : undefined,
      h: f.H,
      up: f.lights[0],
    });
  }
  if (T.lit) {
    /* a small iron window in the back of the bakery. It is lit before anybody else is up */
    const f = at('bakery'),
      l = w.light(f.x - 2.2, 1.5, FRONT[-1] + f.D + 1, '#ff9a48', 9, 5, { tag: 'oven', fl: 'fire', noPool: true });
    l.on = false;
    b.push().t(f.x - 2.2, 1.5, FRONT[-1] + f.D + 0.02);
    b.use(iron(), '#2a2c2c').box(0, -0.3, 0.03, 0.86, 0.6, 0.07, { r: 0.02 });
    b.use(paint(), '#120d0a').box(0, -0.21, 0.07, 0.66, 0.42, 0.01);
    G.panel(l, b, '#ff8a30', 3, (q) => q.box(0, -0.21, 0.072, 0.66, 0.42, 0.012));
    b.use(iron(), '#2a2c2c');
    for (const q of [-0.16, 0.0, 0.16]) b.box(q, -0.22, 0.088, 0.025, 0.44, 0.015);
    G.halo(l, [0, 0, 0.3], 3.4, '#ff8a3c', 0.6).pool(l, [0, -1.46, 0.9], 3, '#ff8a3c', 0.3);
    b.pop();
    L.add('oven', 'place', [l], V(f.x - 2.2, 1.5, FRONT[-1] + f.D), { also: ['bakery.oven'] });
  }
  /* the hill side, towards the lane */
  for (const [id, side, nm, lamp] of [
    ['drugs', 1, '', 1],
    ['hardware', -1, '', 0],
    ['heron', 1, '', 1],
    ['peltier', -1, '', 0],
    ['current', 1, 'Marrow Current', 1],
    ['arcade', -1, 'Sails & Tents', 0],
    ['pinestar', 1, '', 0],
  ] as [string, 1 | -1, string, number][]) {
    const f = at(id);
    X.back(w, f.x, FRONT[1] - f.D, PI, f.W, { seed: f.x + 90, side, name: nm || undefined, lamp: !!lamp, on, h: f.H, up: f.lights[0] });
  }
  /* dumpsters. The first two are hiding places */
  for (const [i, x] of [-52, -38.6, -18.6, 5.6, 30.2, 44.6].entries()) {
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
  /* The bottle bank: three cages, one for each color, and a bell for Lou. Ten cents each */
  b.push().t(24.4, 0, 5.62);
  b.use(timber(), '#7a6448');
  for (let i = 0; i <= 3; i++) for (const z of [0, 0.7]) b.box(-1.35 + i * 0.9, 0, z, 0.06, z ? 0.95 : 1.25, 0.06);
  for (const y of [0.05, 0.45, 0.88]) {
    b.box(0, y, 0.7, 2.76, 0.05, 0.03);
    b.box(0, y, 0, 2.76, 0.05, 0.03);
    for (const s of [1, -1]) b.box(s * 1.35, y, 0.35, 0.03, 0.05, 0.7);
  }
  b.solid(0, 0, 0.35, 2.8, 1.2, 0.8, { nocam: true });
  for (let i = 0; i < 3; i++) {
    b.push().t(-0.9 + i * 0.9, 0.06, 0.35);
    for (let k = 0; k < 4 - i; k++) bottles(b, -0.22 + (k % 2) * 0.4, 0, -0.16 + Math.floor(k / 2) * 0.3, 2, 60 + i * 7 + k);
    b.pop();
  }
  small(b, () => {
    b.use(timber(), '#efe6cc').box(0, 1.28, 0, 2.3, 0.5, 0.03);
    stick(b, cut('bottlebank', 460, 100, (g, a, h) => {
      g.fillStyle = '#efe6cc';
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#7a2a20';
      fit(g, 'Bottles  10¢', a / 2, 36, a * 0.7, 48, F.cap);
      g.fillStyle = '#23405a';
      fit(g, 'ring for Lou. Wipe your feet.', a / 2, 78, a * 0.84, 24, F.mk);
    }), 0, 1.53, 0.018, 2.26, 0.49); // prettier-ignore
    b.use(iron(), '#d8b04a').sphere(1.3, 1.46, 0.1, 0.06, 0.07, 0.06, 8, 6);
  });
  w.obj.bottlebank = b.world(0, 1, 0.8);
  b.pop();
  w.mark('bottlebank', 24.4, 7.6, PI, 0);
  /* and poles down the alley, with a wire to every back door */
  let was: THREE.Vector3[] | null = null;
  for (const x of [-56.8, -31.8, -4.6, 26.8, 55.8]) {
    const p = X.pole(w, x, 9.45, PI / 2, 7.4);
    if (was) X.wires(w, was, p, 0.7);
    was = p;
  }
  void day;
}

// ---------------------------------------------------------------- cars that are not going anywhere
/** somebody's car, with its number */
export function car(b: Town['b'], kind: CarKind, col: string, x: number, y: number, z: number, yaw: number, number: string) {
  let k!: ReturnType<typeof parkedCar>;
  small(b, () => (k = parkedCar(b, kind, col, x, y, z, yaw)));
  const truck = kind === 'pickup' || kind === 'wrecker',
    g = truck ? 0.42 : 0.3,
    /* where the roof begins and ends, from the bumpers */
    [front, back] = {
      sedan: [2.0, 1.65],
      cruiser: [2.05, 1.65],
      wagon: [2.0, 0.25],
      hatch: [1.65, 0.75],
      pickup: [1.9, 2.3],
      wrecker: [1.9, 2.65],
      van: [0.8, 0.2],
    }[kind],
    L = 2 * k.F - front - back;
  b.push().t(x, y, z).ry(yaw);
  // prettier-ignore
  shade(b, [
    [0, g, 0, k.W - 0.1, k.bh - g - 0.04, k.L - 0.12], [0, k.bh - 0.06, (back - front) / 2, k.W * 0.8, k.roof - k.bh, L],
    [0, 0, k.F - 0.86, k.W - 0.3, 0.4, 0.5], [0, 0, 0.98 - k.F, k.W - 0.3, 0.4, 0.5],
  ]);
  plate(b, number, k.F, truck);
  b.pop();
  return k;
}
function parked(T: Town) {
  const { b, fest, v, day } = T,
    N = -15.4,
    S = -8.6;
  car(b, 'sedan', '#6a7a4a', -44.6, 0.03, S, PI / 2, '482 KTR');
  /* Wally's: he stands at the front of it, (6.9, -15.6) */
  car(b, 'wagon', '#8a4a34', 10.4, 0.03, N, -PI / 2, '207 MHB');
  car(b, 'pickup', '#4a6a7a', 26.6, 0.03, S, PI / 2, '6395 DW');
  if (!fest) {
    car(b, 'hatch', '#d9a53a', -19.0, 0.03, S, PI / 2, '918 LGT');
    car(b, 'sedan', '#7a2f2a', -27.4, 0.03, N, -PI / 2, '354 PFN');
    if (v !== 'late') cruiserAt(T, 47, 0.03, N, -PI / 2);
    if (v !== 'late' && v !== 'final') car(b, 'van', '#d8d4c4', 45.2, 0.03, S, PI / 2, '770 HRV');
    if (day === 'sat' || day === 'mon') car(b, 'wagon', '#5a7a6a', -53.0, 0.03, N, -PI / 2, '029 WBL');
  }
  car(b, 'sedan', '#c8bfa4', 40, 0.03, 42.6, -PI / 2, '563 CKE');
  car(b, 'van', '#8a9a94', -96, 0.03, 42.6, -PI / 2, '840 TNS');
  void damp;
}

/** Gil's car. The light bar is a lamp like any other: `lightbar` */
function cruiserAt(T: Town, x: number, y: number, z: number, yaw: number) {
  const { w, b, G, L } = T,
    k = car(b, 'cruiser', '#23405a', x, y, z, yaw, 'MARROW 2');
  if (!T.lit) return;
  const mid = (k.F - 1.5 + (-k.F + 1.15)) / 2 + 0.1,
    out: LightDef[] = [];
  b.push().t(x, y, z).ry(yaw);
  for (const [s, c] of [
    [1, '#ff2a1c'],
    [-1, '#2a5aff'],
  ] as [number, string][]) {
    // prettier-ignore
    const l = w.light(s * 0.3, k.roof + 0.5, mid, c, 16, 9, { tag: 'lightbar', fl: 'pulse', noPool: true, ph: s > 0 ? 0 : 1.43 });
    l.on = false;
    G.panel(l, b, c, 4, (q) => q.box(s * 0.3, k.roof - 0.004, mid, 0.51, 0.13, 0.25, { r: 0.03 }), {});
    G.halo(l, [s * 0.3, k.roof + 0.08, mid], 3.6, c, 0.7).pool(l, [s * 1.6, 0.05, mid], 5, c, 0.3);
    out.push(l);
  }
  L.add('lightbar', 'place', out, b.world(0, k.roof, mid), { gap: 0, also: ['gil', 'cruiser'] });
  b.pop();
}
