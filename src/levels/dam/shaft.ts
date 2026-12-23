import * as THREE from 'three';
import { World } from '../../core/world';
import { mat, glow } from '../../gfx/materials';
import { lake } from '../../gfx/sky';
import { motes, mist, shafts } from '../../gfx/fx';
import * as N from '../../kit/int';
import { Builder } from '../../gfx/builder';
import { E } from '../../core/engine';
import { PI, rng, V, TAU, lerp } from '../../core/util';
import { bulkhead, haz, inEnv } from './shared';
/** where the forty-one-ton bell hangs over black water */
export function shaft(): World {
  const w = new World(0),
    b = w.b,
    R = 10,
    R0 = 4.7,
    H = 15;
  w.name = 'shaft';
  w.env = inEnv({
    fog: { c: '#0c1a1c', d: 0.016, k: 0.08, y: 0, max: 0.9 },
    hemi: { s: '#8ca4aa', g: '#4c5a54', i: 1.55 },
    face: 0.72,
    env: 0.7,
    rim: '#3f7a78',
    amb: 'dam',
    surface: 'metal',
    post: { exposure: 1.3, bloom: 0.65, sat: 0.98, shadow: '#6c7f82', high: '#988866', vig: 0.55 },
  });
  const con = mat('concrete'),
    form = mat('formwork'),
    metal = mat('metal', { rough: 0.75 }),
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
  b.use(mat('metal', { rough: 0.8 }), '#6a7a72');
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
    const bb = new Builder();
    bb.use(mat(null, { rough: 0.42, metal: 0.8, env: 1.4 }), '#7a6a48');
    bb.lathe(
      0,
      -5.1,
      0,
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
      ],
      64,
    );
    bb.use(mat(null, { rough: 0.5, metal: 0.8 }), '#5a4e36');
    for (const [y, r] of [
      [0.32, 2.24],
      [1.0, 1.86],
      [2.9, 1.52],
    ]) {
      const c: number[][] = [];
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * TAU;
        c.push([Math.sin(a) * r, -5.1 + y, Math.cos(a) * r]);
      }
      bb.tube(c, 0.045, 7, false);
    }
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
    const lk = lake(20, 20, { deep: '#04100f', sky: '#0e2a28', low: '#17403a', glit: '#6ad0b8', chop: 0.35 }) as any;
    lk.position.set(0, -2.6, 0);
    w.scene.add(lk);
    w.obj.water = lk;
    const l = w.light(0, -1.6, 0, '#5ad0b8', 60, 14, { tag: 'deep', fl: 'pulse', pri: 1.6 });
    void l;
    w.key = { p: V(-3.5, 14.2, -5.5), t: V(0.4, 1.5, 0.4), c: '#cfe8e4', i: 620, ang: 0.62, r: 26 } as any;
    w.scene.add(shafts(6, [-3.6, -3.6, 3.6, 3.6], -2.6, 9, '#7ae0cc', 0.045, 4));
  }
  // Vale's console on the -x side
  {
    b.push()
      .t(-8.0, 0, 0)
      .ry(PI / 2);
    for (const s of [-1, 0, 1]) {
      b.push().t(s * 1.5, 0, 0.0);
      b.use(metal, '#7c8e82');
      b.box(0, 0, 0, 1.46, 0.9, 0.66, { r: 0.012 });
      b.push().t(0, 0.92, 0.02).rx(0.32);
      b.use(metal, '#a8b4a4');
      b.box(0, 0, 0, 1.42, 0.04, 0.62);
      const r = rng(40 + s);
      for (let k = 0; k < 12; k++) {
        b.use(glow(r.pick(['#ffb03a', '#5aff8a', '#ff5a3a']), r() < 0.7 ? 2.4 : 0.2));
        b.cyl(-0.6 + (k % 6) * 0.24, 0.04, -0.14 + Math.floor(k / 6) * 0.26, 0.026, 0.02, 0.02, 10);
      }
      b.pop();
      b.pop();
    }
    b.solid(0, 0, 0, 4.5, 1.1, 0.7, { nocam: true });
    b.use(metal, '#c8402c');
    b.cyl(0.0, 1.0, 0.12, 0.09, 0.08, 0.05, 18);
    b.pop();
    w.obj.console = V(-7.7, 1.15, 0);
    for (let i = 0; i < 4; i++) {
      const a = -PI / 2 + (i - 1.5) * 0.17;
      N.rack(w, [Math.sin(a) * 9.4, 0, Math.cos(a) * 9.4, a + PI], 2.2, { seed: 60 + i });
    }
    const l = w.light(-7.6, 1.7, 0, '#ffc070', 11, 6, { tag: 'console' });
    void l;
  }
  // ladders of light up the walls, a spiral of pipes
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.39;
    b.use(metal, '#5a6e62');
    const p: number[][] = [];
    for (let k = 0; k <= 3; k++) p.push([Math.sin(a) * 9.8, -4 + k * 6, Math.cos(a) * 9.8]);
    b.tube(p, 0.1, 9, false);
    bulkhead(w, Math.sin(a + 0.39) * 9.85, 2.9, Math.cos(a + 0.39) * 9.85, a + 0.39 + PI, { i: 34, r: 13, tag: 'ring' });
  }
  // way in: tunnel on -z
  N.ceil(w, -1.3, -23, 1.3, -9.7, 2.7, form, '#8a9086');
  N.wall(w, -1.3, -9.8, -1.3, -23, 2.7, { in_: mat('plaster', { bump: 0.35 }), ic: '#b8c8b8', base: '#4a5e52' });
  N.wall(w, 1.3, -23, 1.3, -9.8, 2.7, { in_: mat('plaster', { bump: 0.35 }), ic: '#b8c8b8', base: '#4a5e52' });
  b.use(con, '#8a9488');
  b.quad([-1.3, 0.004, -9.6], [1.3, 0.004, -9.6], [1.3, 0.004, -23], [-1.3, 0.004, -23]);
  b.use(form, '#a8b4ac');
  b.box(0, 2.7, -9.95, 2.6, 0.0, 0.0);
  N.wall(w, 1.3, -22.6, -1.3, -22.6, 2.7, { in_: mat('plaster', { bump: 0.35 }), ic: '#b8c8b8', ops: [{ u: 1.3, w: 1.1, k: 'door' }] });
  w.obj.door = new N.Door(w, 0, 0, -22.6, 0, { w: 1.06, metal: true, col: '#a83a2c', window: true });
  bulkhead(w, -1.2, 2.2, -14, PI / 2, { tag: 'tun', i: 9 });
  bulkhead(w, 1.2, 2.2, -19, -PI / 2, { tag: 'tun', i: 9 });
  b.use(blk, '#0a0e0c');
  b.push().t(0, 0, -9.92);
  b.pop();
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
  w.build();
  return w;
}
