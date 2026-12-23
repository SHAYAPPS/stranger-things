// The east end: School Street and the school, the square with the stone, the playground, and the lot with the boat.
import { timber } from '../../kit/shade';
import * as THREE from 'three';
import { mat } from '../../gfx/materials';
import * as X from '../../kit/ext';
import { cruiser } from '../../kit/harbour';
import { clinic, driveScreen, memorial, school } from '../../kit/landmarks';
import { cut, fit, F, age, stick } from '../../kit/signs';
import { bicycle, bikeRack, logBench, part, price, small } from '../../kit/street';
import { clock, type Town } from './plan';
import { lerp, PI, rng, TAU } from '../../core/util';
const paint = () => mat(null, { rough: 0.62, key: 'wpaint' });
const iron = () => mat('metal', { rough: 0.7 });
export function east(T: Town) {
  const { w, b, L, on, fin, sun } = T;
  // ---- the school looks down Main Street
  const s = school(w, 97, -12, -PI / 2, { lit: on, asleep: fin, day: T.day, hm: clock(T.v, T.day) });
  L.add('school', 'place', [s.light], s.clock);
  w.obj.schoolflag = s.flag;
  w.obj.schoolclock = s.clock;
  w.mark('school', 91.4, -12, -PI / 2)
    .mark('school.cross', 79, -12, PI / 2, 0.03)
    .mark('schoolsign', 89.4, -4.6, PI / 2, 0.1);
  bikeRack(b, 93.4, 0, -22, 0, 7);
  if (sun && T.day !== 'sat') {
    bicycle(b, 92.6, 0, -21.9, 0.1, '#3f7a4a');
    bicycle(b, 94.0, 0, -22.1, -0.1, '#c8a028');
    if (T.day === 'mon') bicycle(b, 94.9, 0, -21.9, PI, '#a8342c', { kid: true });
  }
  X.bench(b, 93.6, 0, -1.6, -PI / 2);
  /* hopscotch, tetherball, a hoop without a net */
  b.use(iron(), '#8a908e').cyl(92.2, 0, -28, 0.045, 0.045, 3.0, 7, { solid: { nocam: true } });
  b.use(mat(null, { rough: 0.8, key: 'wire' }), '#c8c0a8').bar(92.2, 2.95, -28, 92.55, 1.5, -27.8, 0.01, 3);
  b.use(paint(), '#d8a83a').sphere(92.56, 1.4, -27.79, 0.13, 0.13, 0.13, 10, 7);
  T.keep.push([86, -33, 113, 9]);
  // ---- the clinic, beyond the school. Upstairs there is always somebody awake
  const c = clinic(w, 95.4, -47, -PI / 2, { lit: on || T.v === 'dusk', asleep: fin });
  L.add('clinic', 'place', [c.up], c.top, { also: ['aalto.clinic'] });
  L.add('clinic.door', 'place', [c.light], c.door);
  w.mark('clinic', c.door.x, c.door.z, PI / 2);
  X.strip(w, [[84, -46.6], [92.4, -46.6]], 3, { m: mat('concrete'), y: 0.05, crown: 0, col: '#d0cabc' }); // prettier-ignore
  T.keep.push([86, -56, 106, -37]);
  // ---- Pelto's drive-in, closed for the season: from town you see the screen over the roofs, and at night you do not
  const d = driveScreen(w, 137, -6, -PI / 2);
  L.add('screen', 'place', [d.light], d.mid, { also: ['pelto', 'drivein'] });
  w.obj.screen = d.mid;
  T.keep.push([112, -18, 143, 6]);
  // ---- the square: a stone, a chain, two benches that look at it
  const m = memorial(w, 72.6, -26.4, 0);
  w.obj.nest = m.nest;
  w.obj.memorial = m.plate;
  w.mark('memorial', m.front.x, m.front.z, PI, 0);
  X.strip(w, [[72.6, -20.4], [72.6, -24.6]], 1.8, { m: mat('concrete'), y: 0.05, crown: 0, col: '#d8d2c4' }); // prettier-ignore
  b.use(iron(), '#2f3a38');
  for (const x of [66.2, 68.0, 69.8, 71.5, 73.7, 75.4, 77.2, 79]) {
    b.cyl(x, 0, -20.7, 0.06, 0.05, 0.75, 7, { solid: { nocam: true } });
    b.sphere(x, 0.79, -20.7, 0.075, 0.075, 0.075, 7, 5);
  }
  for (const [p, q] of [
    [66.2, 68],
    [68, 69.8],
    [69.8, 71.5],
    [73.7, 75.4],
    [75.4, 77.2],
    [77.2, 79],
  ])
    // prettier-ignore
    b.tube(Array.from({ length: 6 }, (_, i) => [lerp(p, q, i / 5), 0.68 - 0.2 * Math.sin((i / 5) * PI), -20.7]), 0.017, 4, false);
  X.bench(b, 68.9, 0, -25.4, PI / 2 - 0.25);
  X.bench(b, 76.3, 0, -25.4, -PI / 2 + 0.25);
  T.fl.maple(67.6, -31.4, { h: 10.5, seed: 505 });
  T.fl.maple(78.6, -31.8, { h: 9.4, seed: 506 });
  /* chrysanthemums in half barrels */
  const r = rng(45);
  for (const x of [70.6, 74.6]) {
    b.use(timber(), '#7a6248').cyl(x, 0, -24.2, 0.3, 0.36, 0.4, 10);
    b.use(paint());
    small(b, () => {
      for (let i = 0; i < 22; i++) {
        const a = r() * TAU,
          d = Math.sqrt(r()) * 0.32;
        b.col(r.pick(['#d8a02a', '#b8402c', '#c8782a', '#e8c86a', '#5a6a3a']));
        b.sphere(x + Math.cos(a) * d, 0.46 + (0.32 - d) * 0.5, -24.2 + Math.sin(a) * d, 0.055, 0.045, 0.055, 5, 3);
      }
    });
  }
  T.keep.push([65, -34, 80, -20]);
  boatLot(T);
  playground(T);
}

/** nobody has ever asked what is wrong with it */
function boatLot(T: Town) {
  const { w, b } = T;
  cruiser(w, 8.6, 0, -24.9, 0.35, { name: 'Someday' });
  b.push().t(6.2, 0, -21.3).ry(0.12);
  b.use(timber(), '#8a7658');
  for (const s of [1, -1]) b.box(s * 0.52, 0, 0, 0.07, 1.6, 0.07, { rot: true, solid: { nocam: true } });
  b.use(paint(), '#efe6cc').box(0, 0.55, 0, 1.24, 1.05, 0.04);
  const c = cut('forsale74', 270, 220, (g, a, h) => {
    g.fillStyle = '#efe6cc';
    g.fillRect(0, 0, a, h);
    g.fillStyle = '#a8302a';
    fit(g, 'For sale', a / 2, 34, a * 0.8, 48, F.cap);
    const P = [
      ['1974', '$900'],
      ['1976', '$750'],
      ['1979', '$400'],
      ['1982', 'make offer'],
      ['1985', 'do not ask'],
    ];
    P.forEach(([y, p], i) => {
      const Y = 76 + i * 29;
      g.fillStyle = '#23303a';
      fit(g, y, 58, Y, 80, 24, F.mk);
      fit(g, p, 176, Y, 150, 26, F.mk);
      if (i < 4) {
        g.strokeStyle = '#a8302a';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(104, Y + 3);
        g.lineTo(248, Y - 4);
        g.stroke();
      }
    });
    age(g, a, h, 0.9);
  });
  stick(b, c, 0, 1.08, 0.022, 1.2, 0.98);
  b.pop();
  w.obj.someday = b.world(8.6, 1.6, -24.9);
  w.mark('boatlot', 6.4, -20.0, PI, 0.14);
  /* it has weeds of its own, and a mullein taller than Posy */
  T.fl.grass([4.6, -28.6, 13, -21.6], 90, (x, z) => Math.abs(x - 6.2) < 0.9 && z > -22.4, undefined, 0.5, 'weed');
  T.keep.push([4, -29, 13.5, -20]);
}

/** Two swings, a slide that burns in July, a whale of a fish. Every child in town has a scar from here */
function playground(T: Town) {
  const { w, b } = T,
    red = '#b83a2c',
    steel = '#a8b0ae';
  w.mark('park', 66.8, -4.2, 0, 0.14).mark('playground', 63.5, 7.2, 0, 0);
  /* a low pipe rail along the pavement, bent where a sled met it */
  b.use(iron(), '#4a6a5a');
  for (const [p, q] of [
    [56.2, 65.4],
    [68.2, 79.6],
  ]) {
    // prettier-ignore
    const n = Math.round((q - p) / 2.3);
    for (let i = 0; i <= n; i++) b.cyl(lerp(p, q, i / n), 0, -3.4, 0.04, 0.04, 0.72, 6, { solid: { nocam: true } });
    b.tube(Array.from({ length: n * 2 + 1 }, (_, i) => [lerp(p, q, i / (n * 2)), 0.72 - (p > 60 && i === 3 ? 0.13 : 0), -3.4 + (p > 60 && i === 3 ? 0.1 : 0)]), 0.032, 5, false); // prettier-ignore
  }
  /* swings: a high frame, three boards and a tire */
  b.push().t(63.4, 0, 12.6);
  b.use(iron(), steel);
  for (const s of [1, -1]) {
    b.bar(s * 3.6, 0, -1.2, s * 3.3, 2.7, 0, 0.05, 6);
    b.bar(s * 3.6, 0, 1.2, s * 3.3, 2.7, 0, 0.05, 6);
    b.solid(s * 3.5, 0, 0, 0.3, 2.6, 2.3, { nocam: true });
  }
  b.bar(-3.35, 2.7, 0, 3.35, 2.7, 0, 0.055, 6);
  const sw = [-2.4, -0.8, 0.8];
  sw.forEach((x, i) => {
    if (i === 1) return;
    const k = [0.1, -0.06, 0.0][i];
    b.use(iron(), '#8a908e');
    for (const s of [1, -1]) b.bar(x + s * 0.24, 2.7, 0, x + s * 0.24, 0.48, k, 0.008, 3);
    b.use(timber(), ['#a8402c', '#8a7658', '#3f6a8a'][i]).box(x, 0.45, k, 0.56, 0.035, 0.2);
  });
  /* The tire hangs by itself: `w.obj.tire`, `push(k)` */
  const tire = part(w, 2.4, 2.7, 0, 0, (q) => {
    q.use(paint(), '#8a8a80').bar(0, 0, 0, 0, -1.6, 0.0, 0.012, 3);
    q.col('#1c1e1e')
      .push()
      .t(0, -1.92, 0)
      .rx(PI / 2);
    q.lathe(0, -0.1, 0, [[0.19, 0.02], [0.27, 0], [0.33, 0.05], [0.33, 0.15], [0.27, 0.2], [0.19, 0.18], [0.19, 0.02]], 14); // prettier-ignore
    q.pop();
  });
  const pend = { g: tire, p: b.world(2.4, 0.8, 0), a: 0.05, v: 0, push: (k = 1.1) => void (pend.v += k) };
  w.obj.tire = pend;
  w.ups.push((dt, t) => {
    /* 1.9 meters of rope, a little wind */
    pend.v += (-5.1 * Math.sin(pend.a) - pend.v * 0.16 + 0.07 * Math.sin(t * 0.7) * Math.sin(t * 2.3)) * dt;
    pend.a += pend.v * dt;
    tire.rotation.x = pend.a;
    tire.rotation.z = pend.a * 0.18 * Math.sin(t * 0.5);
  });
  /* the middle one swings: `w.obj.swing`, `push(k)`. `a` is how far it is out, `v` how fast */
  const board = part(w, sw[1], 2.7, 0, 0, (q) => {
    q.use(paint(), '#8a908e');
    for (const s of [1, -1]) q.bar(s * 0.24, 0, 0, s * 0.24, -2.22, 0, 0.008, 3);
    q.col('#8a7658').box(0, -2.25, 0, 0.56, 0.035, 0.2);
  });
  const swing = { g: board, p: b.world(sw[1], 0.6, 0), a: -0.02, v: 0, push: (k = 0.9) => void (swing.v += k) };
  w.obj.swing = swing;
  w.ups.push((dt, t) => {
    swing.v += (-4.36 * Math.sin(swing.a) - swing.v * 0.11 + 0.03 * Math.sin(t * 0.6 + 1) * Math.sin(t * 1.9)) * dt;
    swing.a += swing.v * dt;
    board.rotation.x = -swing.a;
  });
  w.obj.swings = sw.map((x) => b.world(x, 0.5, 0));
  b.pop();
  w.mark('swings', 63.4, 10.4, 0, 0);
  /* the slide */
  b.push().t(74.4, 0, 9.2).ry(-0.35);
  b.use(iron(), red);
  for (const s of [1, -1]) {
    b.bar(s * 0.27, 0, -0.9, s * 0.27, 2.6, -0.1, 0.035, 5);
    b.bar(s * 0.27, 2.6, -0.1, s * 0.27, 3.1, 0.3, 0.025, 5);
    b.bar(s * 0.27, 3.1, 0.3, s * 0.3, 2.35, 0.75, 0.025, 5);
    b.bar(s * 0.3, 0, 0.35, s * 0.3, 2.2, 0.35, 0.03, 5);
  }
  for (let i = 0; i < 9; i++) b.box(0, 0.25 + i * 0.27, -0.83 + i * 0.083, 0.54, 0.03, 0.11);
  b.use(mat('metal', { rough: 0.4 }), '#c4ccca');
  const S = [[0, 2.42], [0.5, 2.3], [2.2, 1.15], [3.4, 0.52], [4.1, 0.4], [4.4, 0.4]], // prettier-ignore
    sl = (u: number) => {
      const t = u * (S.length - 1),
        i = Math.min(S.length - 2, Math.floor(t));
      return [lerp(S[i][0], S[i + 1][0], t - i), lerp(S[i][1], S[i + 1][1], t - i)];
    };
  b.surf(4, 12, (u, v) => {
    const [z, y] = sl(v),
      e = Math.abs(u - 0.5) * 2;
    return [(u - 0.5) * 0.62, y + (e > 0.9 ? 0.13 : 0), z];
  }, { flip: true }); // prettier-ignore
  b.surf(4, 12, (u, v) => {
    const [z, y] = sl(v),
      e = Math.abs(u - 0.5) * 2;
    return [(u - 0.5) * 0.64, y - 0.02 + (e > 0.9 ? 0.13 : 0), z];
  }); // prettier-ignore
  b.solid(0, 0, 0.1, 0.8, 2.5, 1.9, { nocam: true });
  b.solid(0, 0, 2.4, 0.7, 0.9, 3.0, { nocam: true });
  /* up the ladder and down: `foot` is where you start, `rung(0..1)` the way up, `at(0..1)` the way down, `yaw` where it points */
  {
    const M = b.M.clone(),
      to = (y: number, z: number) => new THREE.Vector3(0, y, z).applyMatrix4(M);
    w.obj.slide = {
      p: to(1, -1.0),
      foot: to(0, -1.35),
      off: to(0, 4.95),
      yaw: Math.atan2(M.elements[8], M.elements[10]),
      rung: (u: number) => to(lerp(0, 2.42, u), lerp(-1.1, 0.05, u)),
      at: (u: number) => {
        const [z, y] = sl(u);
        return to(y, z);
      },
    };
  }
  b.pop();
  /* the merry-go-round, which has been oiled once */
  b.push().t(74.2, 0, 2.2);
  b.use(iron(), steel).cyl(0, 0, 0, 0.11, 0.09, 0.9, 8);
  const go = part(w, 0, 0, 0, 0, (b) => {
    b.use(iron(), '#3f6a8a').cyl(0, 0.28, 0, 1.25, 1.25, 0.06, 20);
    /* somebody painted one eighth of it and was called in for supper */
    b.col('#d9a03a').quad([0, 0.342, 0], [Math.cos(-0.1) * 1.2, 0.342, -Math.sin(-0.1) * 1.2], [Math.cos(0.3) * 1.2, 0.342, -Math.sin(0.3) * 1.2], [Math.cos(0.68) * 1.2, 0.342, -Math.sin(0.68) * 1.2]); // prettier-ignore
    b.col(steel);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      b.tube([[Math.cos(a) * 0.1, 0.88, Math.sin(a) * 0.1], [Math.cos(a) * 0.75, 0.94, Math.sin(a) * 0.75], [Math.cos(a) * 1.14, 0.84, Math.sin(a) * 1.14], [Math.cos(a) * 1.16, 0.32, Math.sin(a) * 1.16]], 0.022, 5); // prettier-ignore
    }
  });
  const wheel = { g: go, p: b.world(0, 0.9, 0), v: 0, push: (k = 2.4) => void (wheel.v = Math.min(5, wheel.v + k)) };
  w.obj.carousel = wheel;
  w.ups.push((dt) => {
    if (Math.abs(wheel.v) < 0.01) return;
    go.rotation.y += wheel.v * dt;
    wheel.v *= Math.exp(-dt * (0.22 + 0.25 / (0.3 + Math.abs(wheel.v))));
  });
  w.phys.cyl(74.2, 2.2, 1.2, -1, 0.34);
  w.phys.cyl(74.2, 2.2, 0.2, -1, 1);
  b.pop();
  w.mark('carousel', 72.3, 2.2, PI / 2, 0);
  /* The sturgeon: concrete over chicken wire, poured by the class of 1961. You can sit in a row of twelve */
  b.push().t(71.6, 0.42, 16.4).ry(0.9);
  b.use(mat('concrete'), '#8aa09a');
  const spine: number[][] = [
    [0, 0.1, -3.1],
    [0.25, 0.16, -2.2],
    [0.3, 0.3, -1.2],
    [0.1, 0.42, -0.1],
    [-0.12, 0.4, 0.9],
    [-0.1, 0.2, 1.9],
    [0.05, 0.02, 2.7],
  ];
  b.tube(spine, (t) => 0.1 + 0.44 * Math.pow(Math.sin(PI * Math.min(1, 0.06 + t * 0.9)), 0.8), 12);
  b.prism([[-3.0, 0.1], [-3.9, 1.0], [-3.35, 0.15], [-3.75, -0.42]], -0.06, 0.06); // prettier-ignore
  b.push().ry(PI / 2);
  b.pop();
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.3, 0.05, 1.3)
      .ry(s * 0.7);
    b.box(s * 0.35, -0.03, 0, 0.8, 0.08, 0.34, { r: 0.03 });
    b.pop();
  }
  b.use(mat('concrete'), '#c8b890');
  for (let i = 0; i < 9; i++) {
    const t = 0.12 + i * 0.085,
      q = t * 6,
      k = Math.min(5, Math.floor(q)),
      p = spine[k].map((v, j) => lerp(v, spine[k + 1][j], q - k));
    b.sphere(p[0], p[1] + 0.1 + 0.44 * Math.pow(Math.sin(PI * (0.06 + t * 0.9)), 0.8), p[2], 0.09, 0.09, 0.15, 6, 4);
  }
  b.use(paint(), '#1c1f20');
  for (const s of [1, -1]) b.sphere(-0.03 + s * 0.27, 0.22, 2.15, 0.05, 0.06, 0.05, 7, 5);
  b.solid(0.1, -0.4, -0.2, 0.9, 1.0, 4.6, { nocam: true });
  b.pop();
  w.obj.sturgeon = new THREE.Vector3(71.6, 0.9, 16.4);
  w.mark('sturgeon', 70, 13.9, 0.6, 0);
  /* a seesaw, a drinking fountain that works in summer, a log with words in it */
  b.push().t(60.6, 0, 3.0).ry(0.25);
  b.use(iron(), '#4a6a5a').cyl(0, 0, 0, 0.1, 0.06, 0.58, 7);
  b.push().t(0, 0.6, 0).rx(0.2);
  b.use(timber(), '#a8824c').box(0, 0, 0, 0.26, 0.05, 3.3);
  b.use(iron(), red);
  for (const s of [1, -1]) b.tube([[-0.17, 0.05, s * 1.15], [-0.16, 0.26, s * 1.15], [0.16, 0.26, s * 1.15], [0.17, 0.05, s * 1.15]], 0.016, 4); // prettier-ignore
  b.pop();
  b.solid(0, 0, 0, 0.4, 0.7, 3, { nocam: true });
  b.pop();
  b.use(mat('concrete'), '#b8b4a8').cyl(66.9, 0, -1.6, 0.16, 0.2, 0.8, 9, { solid: { nocam: true } });
  b.use(iron(), '#c9cfcc').cyl(66.9, 0.8, -1.6, 0.18, 0.22, 0.07, 10);
  logBench(b, 58.6, 0, -0.9, 0.5, 'This bench is for|people with children|not teenagers. H. Aho');
  X.bench(b, 77.6, 0, 5.6, -PI / 2);
  X.bin(b, 65.6, 0, -2.6);
  b.use(paint(), '#d8a83a').sphere(66.2, 0.12, 9.3, 0.12, 0.12, 0.12, 10, 7);
  /* maples round it, older than the town is here */
  for (const [x, z, h, s] of [
    [58.2, 20.4, 9, 61],
    [68.6, 21.4, 8.6, 62],
    [79, 19.4, 9.6, 63],
    [79.4, 12.2, 8, 64],
    [57.4, 5.6, 7.6, 65],
  ])
    T.fl.maple(x, z, { h, seed: s });
  T.keep.push([57, -4, 80, 20]);
}
