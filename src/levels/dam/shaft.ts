import * as THREE from 'three';
import { World } from '../../core/world';
import { mat } from '../../gfx/materials';
import { lake } from '../../gfx/sky';
import { motes, mist, shafts } from '../../gfx/fx';
import * as N from '../../kit/int';
import { Builder } from '../../gfx/builder';
import { E } from '../../core/engine';
import { PI, rng, V, TAU, lerp } from '../../core/util';
import { aluM, chromeM, clothM, darkM, Dials, finish, Leds, metalM, paintM, Paper, woodM } from '../works/kit';
import * as Q from '../works/props';
import { paint, fit, F } from '../../kit/signs';
import { shaftSheets } from './paper';
import { boardM, bulkheads, conM, haz, inEnv } from './shared';
/** where the forty-one-ton bell hangs over black water */
export function shaft(): World {
  const w = new World(0),
    b = w.b,
    R = 10,
    R0 = 4.7,
    H = 15;
  w.name = 'shaft';
  w.env = inEnv({
    cold: 0.6,
    fog: { c: '#0c1a1c', d: 0.016, k: 0.08, y: 0, max: 0.9 },
    hemi: { s: '#8ca4aa', g: '#4c5a54', i: 1.55 },
    face: 0.72,
    env: 0.7,
    rim: '#3f7a78',
    amb: 'dam',
    surface: 'metal',
    post: { stock: 'works', exposure: 1.3, bloom: 0.65, sat: 0.98, shadow: '#6c7f82', high: '#988866', vig: 0.55 },
  });
  w.obj.paper = new Paper('shaft', 1024, shaftSheets());
  w.obj.leds = new Leds();
  w.obj.dials = new Dials(w);
  const con = conM(),
    form = boardM(),
    metal = metalM(),
    blk = mat(null, { rough: 0.5, key: 'iblack' });
  w.phys.height = (x, z) => {
    const q = Math.hypot(x, z);
    return (q > R0 && q < R + 0.3) || (Math.abs(x) < 1.3 && z < -9 && z > -24) ? 0 : -9;
  };
  w.phys.bounds = [-10, -22.4, 10, 10];
  w.surf = () => 'metal';
  b.use(form, '#a8b4ac');
  {
    /* the round wall, with a doorway cut where the tunnel comes in */ const DA = Math.asin(1.3 / R),
      ring = (a0: number, a1: number, y0: number, y1: number, n: number, m: number) => {
        for (const f of [false, true]) {
          const Q = f ? R + 0.02 : R;
          b.surf(
            n,
            m,
            (u, q) => {
              const a = lerp(a0, a1, u),
                y = lerp(y0, y1, q);
              return [Math.sin(a) * Q, y, Math.cos(a) * Q];
            },
            { flip: f, us: (16 * (a1 - a0)) / TAU, vs: (5 * (y1 - y0)) / (H + 5) },
          );
        }
      };
    ring(PI + DA, PI + TAU - DA, -5, H, 62, 6);
    ring(PI - DA, PI + DA, 2.7, H, 3, 5);
    ring(PI - DA, PI + DA, -5, 0, 3, 2);
  }
  for (let i = 0; i < 28; i++) {
    const a = ((i + 0.5) / 28) * TAU;
    if (Math.abs(Math.atan2(Math.sin(a - PI), Math.cos(a - PI))) < 0.14) continue;
    w.phys.box(Math.sin(a) * (R + 0.1), Math.cos(a) * (R + 0.1), 2.35, 0.5, -1, 6, a);
  }
  b.use(metalM(), '#66766e');
  b.surf(
    64,
    3,
    (u, q) => {
      const a = u * TAU,
        r = lerp(R0, R, q);
      return [Math.sin(a) * r, 0, Math.cos(a) * r];
    },
    { us: 14, vs: 2, flip: true },
  );
  b.surf(
    64,
    1,
    (u, q) => {
      const a = u * TAU;
      return [Math.sin(a) * R0, -q * 0.35, Math.cos(a) * R0];
    },
    { us: 14, vs: 0.3, flip: true },
  );
  {
    const p: number[][] = [];
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * TAU;
      p.push([Math.sin(a) * (R0 + 0.12), Math.cos(a) * (R0 + 0.12)]);
    }
    N.railing(w, p, 0, '#c9a03a');
  }
  // the bell
  {
    const g = new THREE.Group();
    g.position.y = 6.3;
    const bb = new Builder(),
      /* its side, without a corner anywhere */
      prof = new THREE.SplineCurve(
        [
          [2.5, 0],
          [2.42, 0.1],
          [2.2, 0.35],
          [1.85, 0.95],
          [1.62, 1.9],
          [1.5, 2.9],
          [1.3, 3.5],
          [0.85, 3.9],
          [0.3, 4.05],
          [0.001, 4.08],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
      )
        .getPoints(45)
        .map((p) => [Math.max(0.001, p.x), p.y]),
      side = (y: number) => {
        let i = 1;
        while (i < prof.length - 1 && prof[i][1] < y) i++;
        const [a, q] = [prof[i - 1], prof[i]];
        return lerp(a[0], q[0], (y - a[1]) / (q[1] - a[1] || 1));
      };
    bb.use(mat(null, { rough: 0.42, metal: 0.8, env: 1.4 }), '#7a6a48');
    bb.lathe(0, -5.1, 0, prof, 64);
    bb.use(mat(null, { rough: 0.5, metal: 0.8 }), '#5a4e36');
    for (const y of [0.32, 1.0, 2.9]) {
      const c: number[][] = [],
        r = side(y) + 0.01;
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * TAU;
        c.push([Math.sin(a) * r, -5.1 + y, Math.cos(a) * r]);
      }
      bb.tube(c, 0.045, 7, false);
    }
    /* what the founder wrote on it, five times round */
    bb.use(mat(null, { map: castWords(), rough: 0.42, metal: 0.72, env: 1.3, key: 'bellwords' }));
    bb.surf(
      64,
      2,
      (u, q) => {
        const a = u * TAU,
          y = 1.34 + q * 0.34,
          r = side(y) + 0.006;
        return [Math.sin(a) * r, -5.1 + y, Math.cos(a) * r];
      },
      { us: 5, vs: 1, flip: true },
    );
    bb.use(metal, '#3c4a44');
    bb.cyl(0, -1.05, 0, 0.5, 0.5, 1.4, 20);
    bb.box(0, 0.1, 0, 3.2, 0.5, 0.6);
    bb.build(g);
    g.traverse((m: any) => {
      if (m.isMesh) {
        m.castShadow = m.receiveShadow = true;
      }
    });
    w.scene.add(g);
    w.obj.bell = g;
    w.obj.bellK = 0;
    w.ups.push((dt, t) => {
      w.obj.bellK = Math.max(0, w.obj.bellK - dt * 0.35);
      g.rotation.z = 0.012 * w.obj.bellK * Math.sin(t * 38);
      g.position.x = 0.02 * w.obj.bellK * Math.sin(t * 61);
    });
  }
  b.use(metal, '#4a5a52');
  for (const s of [1, -1]) {
    b.box(0, 6.3, s * 0.9, R * 2 + 0.2, 0.7, 0.4);
    b.box(s * 0.9, 7.0, 0, 0.4, 0.6, R * 2 + 0.2);
  }
  // striker ram, coming in from the +x wall
  {
    const g = new THREE.Group();
    g.position.set(6.2, 2.1, 0);
    const q = new Builder();
    q.use(metal, '#c8982a');
    q.push().rz(PI / 2);
    q.cyl(0, 0, 0, 0.55, 0.55, 2.6, 20);
    q.use(mat(null, { rough: 0.25, metal: 0.95 }), '#c8ccc4');
    q.cyl(0, 2.6, 0, 0.26, 0.26, 1.2, 16);
    q.use(blk, '#2a2c2a');
    q.cyl(0, 3.5, 0, 0.42, 0.36, 0.45, 18);
    q.pop();
    q.build(g);
    w.scene.add(g);
    w.obj.ram = g;
    b.use(metal, '#5a6a60');
    b.box(7.4, 0, 0, 3, 1.5, 1.5, { solid: true, r: 0.03 });
    b.use(mat(null, { map: haz(1), rough: 0.6, key: 'haz' }));
    b.push().t(7.4, 1.2, 0.76);
    b.pic(0, 0, 0, 2.9, 0.24);
    b.pop();
    b.push().t(7.4, 1.2, -0.76).ry(PI);
    b.pic(0, 0, 0, 2.9, 0.24);
    b.pop();
  }
  // water, with something else's light in it
  {
    /* the eight lamps stand in it upside down */
    const lamps = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * TAU + 0.78;
      return [Math.sin(a) * 9.7, 2.9, Math.cos(a) * 9.7, 1.5, 0.95, 0.45];
    });
    const lk = lake(20, 20, { deep: '#0a2826', sky: '#163a37', low: '#2a5e56', glit: '#6ad0b8', chop: 0.5, lamps });
    lk.position.set(0, -2.6, 0);
    w.scene.add(lk);
    w.obj.water = lk;
    w.light(0, -1.6, 0, '#5ad0b8', 60, 14, { tag: 'deep', fl: 'pulse', pri: 1.6 });
    w.key = { p: V(-3.5, 14.2, -5.5), t: V(0.4, 1.5, 0.4), c: '#cfe8e4', i: 620, ang: 0.62, r: 26 };
    w.scene.add(shafts(6, [-3.6, -3.6, 3.6, 3.6], -2.6, 9, '#7ae0cc', 0.045, 4));
  }
  // Vale's console on the -x side
  console_(w, metal);
  // ladders of light up the walls, a spiral of pipes
  const ring8: number[][] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.39;
    b.use(metal, '#5a6e62');
    const p: number[][] = [];
    for (let k = 0; k <= 3; k++) p.push([Math.sin(a) * 9.8, -4 + k * 6, Math.cos(a) * 9.8]);
    b.tube(p, 0.1, 9, false);
    ring8.push([Math.sin(a + 0.39) * 9.85, 2.9, Math.cos(a + 0.39) * 9.85, a + 0.39 + PI]);
  }
  bulkheads(w, ring8, { i: 34, r: 13, tag: 'ring', k: 4 });
  // way in: tunnel on -z
  N.ceil(w, -1.3, -23, 1.3, -9.7, 2.7, form, '#8a9086');
  N.wall(w, -1.3, -9.8, -1.3, -23, 2.7, { in_: mat('plaster', { bump: 0.2 }), ic: '#b8c8b8', base: '#4a5e52' });
  N.wall(w, 1.3, -23, 1.3, -9.8, 2.7, { in_: mat('plaster', { bump: 0.2 }), ic: '#b8c8b8', base: '#4a5e52' });
  b.use(con, '#8a9488');
  b.quad([-1.3, 0.004, -9.6], [1.3, 0.004, -9.6], [1.3, 0.004, -23], [-1.3, 0.004, -23]);
  b.use(form, '#a8b4ac');
  N.wall(w, 1.3, -22.6, -1.3, -22.6, 2.7, { in_: mat('plaster', { bump: 0.2 }), ic: '#b8c8b8', ops: [{ u: 1.3, w: 1.1, k: 'door' }] });
  w.obj.door = new N.Door(w, 0, 0, -22.6, 0, { w: 1.06, metal: true, col: '#a83a2c', window: true });
  bulkheads(
    w,
    [
      [-1.22, 2.2, -14, PI / 2],
      [1.22, 2.2, -19, -PI / 2],
    ],
    { tag: 'tun', i: 9, k: 4 },
  );
  way(w);
  {
    const d = motes(150, [9, 6, 9], {
      c: '#a8e8d8',
      size: 0.014,
      vel: [0.01, 0.05, 0.01],
      swirl: 0.3,
      add: true,
      kind: 'dot',
      op: 0.45,
    } as any) as any;
    w.scene.add(d);
    w.ups.push(() => d.follow?.(E.cam));
    w.scene.add(mist(10, [-4, -4, 4, 4], -1.6, 6, '#5ab0a0', 0.13, 2));
  }
  w.obj.hum = V(0, 2.4, 0);
  w.mark('door', 0, -21.6, 0, 0)
    .mark('tunnel', 0, -14, 0, 0)
    .mark('in', 0, -8.2, 0, 0)
    .mark('console', -6.9, 0, -PI / 2, 0)
    .mark('vale', -6.85, 0.9, PI / 2, 0)
    .mark('wren', -5.6, -4.4, 0.7, 0)
    .mark('north', 0.5, -6.4, 0, 0)
    .mark('east', 5.6, 4.2, -PI * 0.75, 0)
    .mark('south', 0, 6.6, PI, 0)
    .mark('west', -6.2, 2.8, PI / 2, 0)
    .mark('edge', -2.2, -5.2, 0.4, 0);
  return finish(w);
}

/** Thirteen metres, one step for every year. The bell stands at the end of them, and grows */
function way(w: World) {
  const b = w.b,
    O = w.obj,
    paper: Paper = O.paper,
    leds: Leds = O.leds,
    /* the face of the wall */
    X = 1.22;
  /* ribs */
  for (let i = 0; i < 6; i++) {
    const z = -21.25 + i * 2.13;
    b.use(metalM(), '#54685e');
    for (const s of [1, -1]) {
      b.box(s * 1.235, 0, z, 0.13, 2.7, 0.16);
      b.box(s * 1.16, 0, z, 0.03, 2.62, 0.24);
      b.push()
        .t(s * 1.08, 2.5, z)
        .rz(s * 0.785);
      b.box(0, -0.05, 0, 0.42, 0.1, 0.12);
      b.pop();
    }
    b.box(0, 2.58, z, 2.6, 0.12, 0.16);
    b.box(0, 2.565, z, 2.3, 0.02, 0.24);
  }
  /* something soft to walk on, from the line */
  b.use(mat('carpet'), '#2c4a48');
  b.box(0, 0.003, -15.55, 1.35, 0.008, 11.3);
  b.use(paintM(), '#c8a03a');
  b.box(0, 0.005, -21.25, 2.4, 0.004, 0.09);
  /* cables, all of them going the same way */
  const r = rng(77);
  for (let i = 0; i < 7; i++) {
    b.use(darkM(), ['#1c1a18', '#5a2a20', '#1c1a18', '#23404a', '#1c1a18', '#6a5a2c', '#1c1a18'][i]);
    const p: number[][] = [];
    for (let k = 0; k <= 6; k++) p.push([X - 0.02, 2.12 + i * 0.045 - (k % 2) * 0.018 * r(), -22.5 + k * 2.1]);
    b.tube(p, 0.014 + 0.006 * r(), 5, false);
  }
  /* 1951 to 1985: how long they waited for an answer */
  for (let i = 0; i < 36; i++) {
    const s = i % 2 ? -1 : 1,
      z = -20.85 + i * 0.302;
    /* a rib is in the way: hang it beside the rib */
    let q = z;
    for (let k = 0; k < 6; k++) {
      const c = -21.25 + k * 2.13;
      if (Math.abs(q - c) < 0.31) q = c + (q < c ? -0.31 : 0.31);
    }
    b.push()
      .t(s * X, 1.52, q)
      .ry((-s * PI) / 2);
    if (i < 35) {
      b.use(woodM(), '#4a3020');
      b.box(0, -0.1, 0.006, 0.37, 0.2, 0.014);
      paper.pic(b, 'y' + (1951 + i), 0, 0, 0.0145, 0.34);
    } else {
      /* and a place for the next one */
      b.use(darkM(), '#141210');
      for (const x of [-0.13, 0.13]) b.box(x, -0.006, 0.002, 0.012, 0.012, 0.002);
      paper.pic(b, 'next', 0, 0.01, 0.003, 0.2, { m: mat(null, { map: paper.t, transparent: true, opacity: 0.8, rough: 1, key: 'pencil' }) });
    }
    b.pop();
  }
  /* by the door: how things stand, and what to put on your feet */
  b.push()
    .t(X, 1.62, -21.93)
    .ry(-PI / 2);
  b.use(metalM(), '#1c3040');
  b.box(0, -0.25, 0.006, 0.96, 0.5, 0.012);
  paper.pic(b, 'answer', 0, 0, 0.0135, 0.94);
  b.pop();
  b.push()
    .t(-X, 0, -21.93)
    .ry(PI / 2);
  paper.pic(b, 'felt', 0, 1.78, 0.008, 0.62);
  b.use(woodM(), '#6a4a2c');
  for (const y of [0.18, 0.44]) b.box(0, y, 0.13, 0.92, 0.022, 0.25);
  for (const s of [1, -1]) b.box(s * 0.45, 0, 0.13, 0.022, 0.6, 0.25);
  for (let i = 0; i < 6; i++) {
    /* four pairs. One of them is out */
    if (i === 4) continue;
    b.push().t(-0.3 + (i % 3) * 0.3, i < 3 ? 0.202 : 0.462, 0.14);
    for (const s of [1, -1]) {
      b.use(clothM(), ['#7a7466', '#6a6458', '#84705a'][i % 3]);
      b.box(s * 0.05, 0, 0, 0.082, 0.018, 0.235, { r: 0.008 });
      b.sphere(s * 0.05, 0.026, 0.055, 0.042, 0.032, 0.066, 8, 6);
    }
    b.pop();
  }
  b.pop();
  /* round the corner, a case of tuning forks, from the length of a hand to the length of an arm */
  b.push().t(-2.52, 0, -9.62).ry(Math.atan2(2.52, 9.62));
  b.use(woodM(), '#4a3020');
  b.box(0, 1.02, 0.03, 0.86, 0.8, 0.06, { r: 0.006 });
  b.use(clothM(), '#23404a');
  b.box(0, 1.05, 0.062, 0.8, 0.74, 0.004);
  b.use(chromeM(), '#c8ccc8');
  for (let i = 0; i < 7; i++) {
    if (i === 5) continue;
    const x = -0.34 + i * 0.105 + i * i * 0.0022,
      L = 0.13 + i * 0.075;
    b.cyl(x, 1.74 - L - 0.09, 0.08, 0.0055 + i * 0.0006, 0.0055 + i * 0.0006, 0.1, 6);
    b.tube(
      [
        [x - 0.012 - i * 0.0018, 1.74, 0.08],
        [x - 0.012 - i * 0.0018, 1.74 - L, 0.08],
        [x, 1.74 - L - 0.015, 0.08],
        [x + 0.012 + i * 0.0018, 1.74 - L, 0.08],
        [x + 0.012 + i * 0.0018, 1.74, 0.08],
      ],
      0.0045 + i * 0.0006,
      5,
    );
  }
  paper.pic(b, 'forks', 0, 0.95, 0.008, 0.5, { rz: 0.02 });
  b.pop();
  O.forks = V(-2.45, 1.45, -9.5);
  O.plates = V(0, 1.5, -15.5);
  O.answer = V(1.2, 1.45, -21.93);
  O.slippers = V(-1.1, 0.5, -21.93);
  b.push()
    .t(X, 1.95, -10.62)
    .ry(-PI / 2);
  paper.pic(b, 'whistle', 0, 0, 0.006, 0.6);
  b.pop();
  /* over the way in: it listens, and it says so */
  b.push().t(0, 2.44, -9.98).ry(PI);
  b.use(darkM(), '#1c211f');
  b.box(0, -0.085, 0, 0.92, 0.19, 0.1, { r: 0.012 });
  word(b, leds, 'QUIET', 0, 0.01, 0.052, 0.115);
  b.pop();
  /* and the frame round it */
  b.use(metalM(), '#4a5c54');
  for (const s of [1, -1]) b.box(s * 1.22, 0, -9.86, 0.2, 2.7, 0.3);
  b.box(0, 2.5, -9.86, 2.6, 0.24, 0.3);
  b.use(mat(null, { map: haz(1), rough: 0.6, key: 'haz' }));
  for (const s of [1, -1]) {
    b.push()
      .t(s * 1.115, 1.25, -9.86)
      .ry((-s * PI) / 2)
      .rz(PI / 2);
    b.pic(0, 0, 0.002, 2.4, 0.2);
    b.pop();
  }
  /* ---- beside his desk: a chair he does not use, one cup, soup, the count */
  N.swivel(w, [-7.5, 0, -3.3, 2.1], '#4a2f24');
  b.push().t(-7.62, 0.9, -3.38).ry(2.1);
  b.push().t(0, 0.09, -0.12);
  Q.jacket(b, '#7a6a4a', { L: 0.42, thin: 1.3, trim: '#5a4c34', hanger: false, zip: false });
  b.pop();
  b.pop();
  b.push()
    .t(-8.4, 0, 3.05)
    .ry(PI / 2 + 0.06);
  b.use(woodM(), '#6a4a2c');
  b.box(0, 0.7, 0, 0.86, 0.03, 0.5, { r: 0.006 });
  b.box(0, 0.6, 0, 0.78, 0.1, 0.42);
  for (const x of [-0.38, 0.38]) for (const q of [-0.2, 0.2]) b.box(x, 0, q, 0.045, 0.7, 0.045);
  b.box(0, 0.2, 0, 0.78, 0.02, 0.42);
  b.solid(0, 0, 0, 0.86, 0.73, 0.5, { nocam: true });
  paper.flat(b, 'count', -0.14, 0.7315, 0.03, 0.09, 0.36);
  b.use(paintM(), '#c8a03a');
  b.push()
    .t(0.08, 0.735, 0.12)
    .ry(0.7)
    .rz(PI / 2);
  b.cyl(0, 0, 0, 0.0036, 0.0036, 0.15, 6);
  b.pop();
  Q.mug(b, 0.3, 0.73, 0.1, '#e8e4d6', { full: true, yaw: 0.8 });
  Q.thermos(b, 0.32, 0.73, -0.12, '#4a5a68', false);
  /* two weeks of soup */
  for (let i = 0; i < 9; i++) {
    b.use(paintM(), i % 3 === 1 ? '#c87a2c' : '#a83a2c');
    b.cyl(-0.3 + (i % 5) * 0.085, 0.22 + (i > 4 ? 0.101 : 0), -0.05 + (i > 4 ? 0.01 : 0), 0.036, 0.036, 0.1, 12);
    b.use(chromeM(), '#c0bcb0');
    b.cyl(-0.3 + (i % 5) * 0.085, 0.318 + (i > 4 ? 0.101 : 0), -0.05 + (i > 4 ? 0.01 : 0), 0.037, 0.037, 0.004, 12);
  }
  b.pop();
  O.count = V(-8.3, 0.85, 3.05);
  /* somebody thought of this in 1951 and nobody has moved it since */
  b.push().t(4.55, 0.98, 1.78).ry(Math.atan2(4.55, 1.78));
  b.use(clothM(), '#e8dcc4');
  const q: number[][] = [];
  for (let i = 0; i <= 28; i++) q.push([Math.sin((i / 28) * TAU) * 0.29, Math.cos((i / 28) * TAU) * 0.29 - 0.3, 0.09]);
  b.tube(q, 0.062, 9, false);
  b.use(clothM(), '#b8402c');
  for (let k = 0; k < 4; k++) {
    const c: number[][] = [];
    for (let i = 0; i <= 5; i++) {
      const a = (k / 4) * TAU + 0.6 + (i / 5) * 0.42;
      c.push([Math.sin(a) * 0.29, Math.cos(a) * 0.29 - 0.3, 0.09]);
    }
    b.tube(c, 0.0645, 9, false);
  }
  Q.sag(b, [-0.2, -0.09, 0.14], [0.2, -0.09, 0.14], 0.14, 0.008, '#c8b88a', 10);
  b.pop();
  O.buoy = V(4.6, 0.7, 1.8);
  w.ups.push((_d, t) => {
    const k = O.bellK || 0;
    leds.set(0, 0.72 + 0.12 * Math.sin(t * 0.8) + 0.9 * k);
  });
}
// ---------------------------------------------------------------- where he listens
/** Three steel desks bolted together in 1951, and everything that has been added since. The one who works here stands: x runs from left to right for him */
function console_(w: World, metal: THREE.Material) {
  const b = w.b,
    O = w.obj,
    leds: Leds = O.leds,
    dials: Dials = O.dials,
    paper: Paper = O.paper,
    r = rng(40);
  const knob = (x: number, y: number, R = 0.017) => {
    b.push()
      .t(x, y, 0)
      .rx(PI / 2);
    b.use(darkM(), '#17160f');
    b.cyl(0, 0, 0, R, R * 0.86, 0.02, 12);
    b.pop();
    const a = r.r(-2, 2);
    b.use(paintM(), '#e8e0cc');
    b.push().t(x, y, 0.0205).rz(a);
    b.box(0, R * 0.2, 0, R * 0.16, R * 0.62, 0.001);
    b.pop();
  };
  const toggle = (x: number, y: number, on: boolean) => {
    b.use(darkM(), '#23241f');
    b.box(x, y - 0.018, 0.002, 0.022, 0.036, 0.004);
    b.use(chromeM(), '#c8c8c0');
    b.bar(x, y, 0.004, x, y + (on ? 0.012 : -0.012), 0.026, 0.0034, 6);
  };
  const faces: Record<string, () => void> = {
    /* what it hears */
    '-1'() {
      b.use(darkM(), '#15160f');
      b.box(-0.24, -0.08, 0.005, 0.84, 0.31, 0.01, { r: 0.003 });
      dials.chart(b, -0.24, 0.075, 0.0112, 0.8, 1);
      paper.pic(b, 'heard', -0.24, -0.115, 0.002, 0.24);
      for (let i = 0; i < 4; i++) dials.round(b, 0.35 + (i % 2) * 0.2, 0.15 - Math.floor(i / 2) * 0.2, 0, 0.086, i, { dark: true, d: 0.014 });
      for (let i = 0; i < 9; i++) knob(-0.6 + i * 0.09, -0.21);
      for (let i = 0; i < 12; i++)
        leds.put(b, 0.3 + (i % 6) * 0.06, -0.19 - Math.floor(i / 6) * 0.05, 0, 0.014, 0.014, r.pick(['#ffb03a', '#5aff8a']), 2.6, {
          g: 2,
          r: r() < 0.4 ? 21 + r() * 4 : 0,
          ph: r(),
        });
    },
    /* what it says */
    '0'() {
      for (let i = 0; i < 5; i++) dials.round(b, -0.5 + i * 0.25, 0.14, 0, 0.108, 4 + i, { dark: true, d: 0.016, red: i === 2 ? 0.75 : undefined });
      b.use(mat(null, { map: haz(1), rough: 0.6, key: 'haz' }));
      b.pic(0, -0.145, 0.002, 0.27, 0.2);
      b.push()
        .t(0, -0.145, 0)
        .rx(PI / 2);
      b.use(metalM(), '#3a423c');
      b.cyl(0, 0, 0, 0.082, 0.078, 0.022, 20);
      b.use(chromeM(), '#b8b8b0');
      b.cyl(0, 0.022, 0, 0.04, 0.04, 0.02, 14);
      b.use(darkM(), '#c0281a');
      b.cyl(0, 0.04, 0, 0.062, 0.056, 0.02, 20);
      b.pop();
      paper.pic(b, 'strike', -0.27, -0.1, 0.002, 0.2);
      paper.pic(b, 'once', 0.27, -0.12, 0.002, 0.15, { rz: -0.05 });
      for (let i = 0; i < 5; i++) for (const s of [1, -1]) toggle(s * (0.2 + i * 0.1), -0.22, r() < 0.6);
    },
    /* what it costs */
    '1'() {
      for (let i = 0; i < 6; i++) {
        b.use(darkM(), '#15160f');
        b.box(-0.58 + i * 0.105, -0.11, 0.003, 0.09, 0.34, 0.006);
        dials.edge(b, -0.58 + i * 0.105, 0.06, 0.0066, 0.066, 0.3, 9 + i);
      }
      /* thirty-six. One is not sure */
      b.use(darkM(), '#1c211c');
      b.box(0.36, -0.09, 0.003, 0.46, 0.34, 0.006);
      for (let i = 0; i < 36; i++)
        leds.put(b, 0.175 + (i % 6) * 0.074, 0.205 - Math.floor(i / 6) * 0.05, 0.006, 0.02, 0.02, i < 35 ? '#ffb45a' : '#7affd0', i < 35 ? 2.1 : 3, {
          g: i < 35 ? 3 : 4,
        });
      for (let i = 0; i < 6; i++) knob(-0.58 + i * 0.105, -0.17, 0.015);
      for (let i = 0; i < 8; i++) toggle(0.12 + i * 0.066, -0.19, r() < 0.5);
    },
  };
  b.push()
    .t(-8.0, 0, 0)
    .ry(PI / 2);
  for (const s of [-1, 0, 1]) {
    b.push().t(s * 1.5, 0, 0);
    b.use(metal, '#7c8e82');
    b.box(0, 0.06, 0, 1.46, 0.84, 0.66, { r: 0.012 });
    b.use(darkM(), '#1c211f');
    b.box(0, 0, -0.03, 1.4, 0.07, 0.56);
    for (const d of [-0.355, 0.355]) {
      b.use(metal, '#6f8177');
      b.box(d, 0.12, 0.334, 0.66, 0.66, 0.014, { r: 0.004 });
      b.use(darkM(), '#23291f');
      for (let i = 0; i < 5; i++) b.box(d, 0.2 + i * 0.034, 0.342, 0.34, 0.01, 0.002);
      b.use(chromeM(), '#a8a898');
      b.box(d - Math.sign(d) * 0.27, 0.5, 0.348, 0.018, 0.09, 0.018);
    }
    b.push().t(0, 0.92, 0.02).rx(0.32);
    b.use(metal, '#a8b4a4');
    b.box(0, 0, 0, 1.42, 0.04, 0.62);
    b.use(aluM(), '#8a9288');
    for (const e of [-0.31, 0.31]) b.box(0, -0.008, e, 1.44, 0.056, 0.018);
    b.push()
      .t(0, 0.0405, 0)
      .rx(-PI / 2);
    faces[String(s)]();
    b.pop();
    if (s === -1) {
      b.use(darkM(), '#1c1a16');
      Q.headphones(b, 0.02, 0.05, 0.2, 0.5);
    }
    b.pop();
    b.pop();
  }
  b.solid(0, 0, 0, 4.5, 1.1, 0.7, { nocam: true });
  /* two lamps on necks: this is where the light comes from */
  const q = new Builder();
  q.use(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(4) }));
  for (const s of [1, -1]) {
    b.push().t(s * 2.05, 1.0, -0.2);
    b.use(metalM(), '#3a4a42');
    b.cyl(0, 0, 0, 0.05, 0.045, 0.03, 14);
    b.use(chromeM(), '#a8a89c');
    b.tube(
      [
        [0, 0.02, 0],
        [0, 0.3, -0.02],
        [-s * 0.03, 0.47, 0.05],
        [-s * 0.09, 0.5, 0.18],
        [-s * 0.12, 0.44, 0.26],
      ],
      0.009,
      7,
    );
    b.push()
      .t(-s * 0.12, 0.4, 0.28)
      .rx(-0.35);
    b.use(mat(null, { rough: 0.45, metal: 0.4, side: THREE.DoubleSide, key: 'shaftshade' }), '#2f4a42');
    b.cyl(0, -0.05, 0, 0.085, 0.032, 0.1, 18, { cap: false });
    q.M.copy(b.M);
    q.sphere(0, -0.035, 0, 0.028, 0.034, 0.028, 10, 7);
    b.pop();
    b.pop();
  }
  b.pop();
  O.console = V(-7.7, 1.15, 0);
  w.light(-7.5, 1.95, 0, '#ffc070', 3.8, 6, { tag: 'console', mesh: q.build(w.scene).children as any });
  for (let i = 0; i < 4; i++) {
    const a = -PI / 2 + (i - 1.5) * 0.17;
    Q.gearRack(b, Math.sin(a) * 9.4, Math.cos(a) * 9.4, a + PI, { H: 2.2, W: 0.62, seed: 60 + i, leds, dials, ch: 16 + i * 2, g: 1, col: '#4a5a52' });
  }
  leds.set(4, 0.6);
  w.ups.push((_d, t) => {
    const k = O.bellK || 0;
    for (let i = 0; i < 9; i++)
      dials.set(i, 0.14 + 0.05 * Math.sin(t * 0.4 + i * 1.7) + 0.62 * k * (0.75 + 0.25 * Math.sin(t * 9 + i * 2)), 0.008 + 0.07 * k);
    for (let i = 0; i < 6; i++) dials.set(9 + i, 0.62 - i * 0.06 + 0.02 * Math.sin(t * 0.23 + i));
    leds.set(1, 1 + 0.8 * k);
    leds.set(4, 0.5 + 0.5 * Math.sin(t * 1.9) + k);
  });
}
/** the founder's line, in raised letters */
const castWords = () =>
  paint('bellwords', 512, 64, (g, w, h) => {
    const t = (dx: number, dy: number, c: string) => {
      g.fillStyle = c;
      fit(g, 'I ASK', w * 0.3 + dx, h / 2 + 2 + dy, w * 0.44, 50, F.ov, 800);
      fit(g, '1951', w * 0.78 + dx, h / 2 + 2 + dy, w * 0.3, 38, F.ov, 800);
      g.fillRect(w * 0.56 + dx - 4, h / 2 + dy - 4, 8, 8);
    };
    g.fillStyle = '#776847';
    g.fillRect(0, 0, w, h);
    t(2, 3, '#4a3f28');
    t(-1, -2, '#b09c6e');
    t(0, 0, '#94835a');
  });
/** letters made of small lamps in a row: enough for one word over a door */
const DOTS: Record<string, string[]> = {
  Q: ['01110', '10001', '10001', '10101', '10010', '01101'],
  U: ['10001', '10001', '10001', '10001', '10001', '01110'],
  I: ['111', '010', '010', '010', '010', '111'],
  E: ['1111', '1000', '1110', '1000', '1000', '1111'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100'],
};
function word(b: Builder, leds: Leds, s: string, x: number, y: number, z: number, h: number) {
  const d = h / 6;
  let W = -d;
  for (const c of s) W += (DOTS[c][0].length + 1) * d;
  let q = x - W / 2;
  for (const c of s) {
    DOTS[c].forEach((row, j) =>
      [...row].forEach(
        (k, i) => k === '1' && leds.put(b, q + (i + 0.5) * d, y + h / 2 - (j + 0.5) * d, z, d * 0.8, d * 0.8, '#5affc0', 2.2, { g: 0, d: 0.004 }),
      ),
    );
    q += (DOTS[c][0].length + 1) * d;
  }
}
