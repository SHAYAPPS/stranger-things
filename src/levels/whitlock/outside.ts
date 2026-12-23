// What you see from the windows of 120 Shoreline Road: the porch and the lake in front, the Makis' next door, and at the back
// a yard, a board fence, the alley and the rear walls of the shops. Nobody walks here; it only has to be true from inside.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { halo, Moths } from '../../gfx/fx';
import { lake } from '../../gfx/sky';
import * as X from '../../kit/ext';
import { C, clamp, noise2, PI, rng, smooth, V } from '../../core/util';
import type { LightDef, World } from '../../core/world';
import { print } from './prints';
const white = () => mat(null, { rough: 0.55, key: 'ipaint' });
/** a street lamp whose every part can be shown and hidden together */
export function lampPost(w: World, x: number, z: number, yaw: number, o: Parameters<typeof X.streetLamp>[4] = {}) {
  const keep = w.b,
    b = (w.b = new Builder());
  const l = X.streetLamp(w, x, z, yaw, o);
  w.b = keep;
  const parts = [b.build(w.scene), l.mesh, l.halo, l.cone, l.decal] as THREE.Object3D[],
    at = l.p.clone();
  return {
    l,
    at,
    /** put it there, or make it as if it had never been there */
    show(on: boolean) {
      for (const p of parts) p.visible = on;
      l.on = on;
      l.noPool = !on;
    },
    /** move it, for the next time somebody looks */
    to(nx: number, nz: number) {
      const dx = nx - x,
        dz = nz - z;
      x = nx;
      z = nz;
      for (const p of parts) {
        p.position.x += dx;
        p.position.z += dz;
      }
      l.p.x += dx;
      l.p.z += dz;
      at.copy(l.p);
    },
  };
}
export function outside(w: World, gy: number) {
  const keep = w.b,
    /* none of this throws a shadow into the house, so it costs nothing in the shadow pass */
    b = (w.b = new Builder());
  b.cast = false;
  const grass = mat('grass'),
    con = mat('concrete'),
    sid = mat('siding'),
    r = rng(120),
    S = print(),
    dusk: ((k: number) => void)[] = [];
  const h0 = w.phys.height;
  w.phys.height = () => gy;
  const green = (x: number, z: number) => C('#ffffff').multiplyScalar(0.8 + 0.34 * noise2(x * 0.3, z * 0.3));
  X.terrain(w, [-34, 6, 34, 30], 4, () => grass, green);
  X.terrain(w, [-34, -24, 34, -4], 4, () => grass, green);
  X.terrain(w, [-34, -4, -5, 6], 4, () => grass, green);
  X.terrain(w, [5, -4, 34, 6], 4, () => grass, green);
  X.strip(
    w,
    [
      [0.6, 7.2],
      [0.6, 12.6],
    ],
    1.3,
    { m: con, y: 0.03, crown: 0, step: 3 },
  );
  X.strip(
    w,
    [
      [-34, 13.4],
      [34, 13.4],
    ],
    1.7,
    { m: con, y: 0.06, crown: 0, step: 8 },
  );
  X.strip(
    w,
    [
      [-34, 18.6],
      [34, 18.6],
    ],
    7,
    { m: con, y: 0.03, col: '#6a6c70', step: 8 },
  );
  X.strip(
    w,
    [
      [-34, -18.6],
      [34, -18.6],
    ],
    4.6,
    { m: con, y: 0.03, crown: 0, col: '#a89c88', step: 8 },
  );
  X.boards(
    w,
    [
      [-15, -15.8],
      [15, -15.8],
    ],
    1.75,
    '#9a8a74',
  );
  /* washing line, a barrow, and a square of dug earth with a stick in it: GARDEN, it will say, in the spring */
  b.use(mat('metal', { rough: 0.8 }), '#8a8f8a');
  for (const x of [2.4, 7.4]) {
    b.bar(x, gy, -9.5, x, gy + 2, -9.5, 0.03, 7);
    b.bar(x, gy + 1.96, -9.95, x, gy + 1.96, -9.05, 0.022, 6);
  }
  b.use(mat('fabric', { rough: 1 }), '#d8ccb0');
  for (const z of [-9.85, -9.15]) b.bar(2.4, gy + 1.95, z, 7.4, gy + 1.9, z, 0.004, 3);
  b.use(mat('dirt'), '#7a5a44');
  b.box(-6.2, gy - 0.05, -12, 3, 0.12, 2.2, { r: 0.04 });
  b.use(white(), '#d8c8a0');
  b.bar(-6.2, gy, -11.1, -6.2, gy + 0.7, -11.1, 0.014, 5);
  b.box(-6.2, gy + 0.52, -11.08, 0.34, 0.17, 0.02);
  /* the backs of Third Street: what Main Street does not want you to look at */
  const bk = mat('brick');
  const back = (x0: number, x1: number, h: number, col: string, win: number[], z = -20.6) => {
    b.use(bk, col);
    b.box((x0 + x1) / 2, gy, z - 4, x1 - x0, h, 8);
    b.use(con, '#8f8a80');
    b.box((x0 + x1) / 2, gy + h, z + 0.05, x1 - x0 + 0.1, 0.16, 0.5);
    for (const x of win) {
      b.use(white(), '#cfc6b0');
      b.box(x, gy + h - 1.75, z + 0.02, 1.02, 1.32, 0.06);
      lit.use(panes, r() < 0.62 ? r.pick(['#ffcf86', '#ffb566', '#f0d8a0', '#ffc070']) : '#10141c');
      lit.pic(x, gy + h - 1.09, z + 0.056, 0.86, 1.14);
      b.use(white(), '#cfc6b0');
      b.box(x, gy + h - 1.66, z + 0.066, 0.04, 1.14, 0.02);
      b.box(x, gy + h - 1.12, z + 0.066, 0.86, 0.04, 0.02);
    }
  };
  const panes = glow('#ffffff', 1, { vc: true }),
    lit = new Builder();
  back(-34, -20.4, 6.4, '#b8a090', [-31, -28.4, -24, -22]);
  back(-20.1, -9.8, 5.2, '#c8b8a4', [-18, -15.6, -12]);
  /* Marrow Lanes: long, low, no windows, one door, one bulb */
  back(-9.5, 1.4, 3.9, '#d0c0ac', []);
  back(3.3, 9.6, 6.6, '#a89084', [4.8, 7.9]);
  back(9.9, 21, 5.4, '#c4b09c', [12, 14.6, 18.6]);
  back(21.4, 34, 7, '#9c8c84', [23, 26, 30]);
  /* its name, painted on the brick for the people who park at the back, about thirty years ago */
  S.pic(b, 'lanes', -3.4, gy + 2.45, -20.585, 5.2, 1.05, '#cfc4b4');
  b.use(mat('metal', { rough: 0.8 }), '#7a7f7a');
  for (const [x, z] of [
    [-8.4, -22.5],
    [-1.2, -23.4],
    [5.2, -23],
  ])
    b.box(x, gy + (x > 2 ? 6.6 : 3.9), z, 1.1, 0.8, 0.9);
  b.use(mat('brick'));
  b.box(8.6, gy + 6.6, -22, 0.7, 1.3, 0.6);
  b.box(-17.4, gy + 5.2, -22.4, 0.7, 1.1, 0.6);
  /* the Makis' side wall: the same house as this one, eighteen metres to the west */
  b.push().t(-18, gy, 0);
  b.use(mat('stone', { rough: 0.95 }), '#a8a498');
  b.box(0, 0, 0, 9.94, 0.55, 8.34);
  b.use(sid, '#a9b8a8');
  b.box(0, 0.55, 0, 10, 5.35, 8.4);
  b.push().ry(PI / 2);
  b.prism(
    [
      [-4.2, 5.9],
      [4.2, 5.9],
      [0, 8.9],
    ],
    -5,
    5,
  );
  b.use(mat('shingle'), '#5a4a42');
  for (const s of [1, -1]) {
    b.push()
      .t(s * 2.32, 7.32, 0)
      .rz(-s * 0.62);
    b.box(0, -0.05, 0, 5.7, 0.1, 10.6);
    b.pop();
  }
  b.pop();
  b.use(white(), '#efe8d6');
  for (const z of [4.18, -4.18]) b.box(5, 0.55, z, 0.12, 5.35, 0.12);
  for (const [z, y, c] of [
    [0, 1.4, '#ffc67c'],
    [-2.6, 1.4, '#1a1c22'],
    [1.6, 4.1, '#f8d89a'],
    [-1.8, 4.1, '#1a1c22'],
  ] as [number, number, string][]) {
    b.use(white(), '#efe8d6');
    b.box(5.02, y, z, 0.06, 1.44, 1.16);
    lit.use(panes, c);
    lit
      .push()
      .t(-18 + 5.056, gy + y + 0.72, z)
      .ry(PI / 2);
    lit.pic(0, 0, 0, 0.96, 1.24);
    lit.pop();
    b.box(5.06, y + 0.7, z, 0.02, 0.04, 0.96);
    b.box(5.06, y + 0.1, z, 0.02, 1.24, 0.04);
  }
  /* their porch, seen from the end */
  b.box(0, 0.5, 5.35, 10, 0.1, 2.3);
  b.box(0, 2.98, 5.35, 10.2, 0.16, 2.4);
  for (const x of [-4.9, 4.9]) b.box(x, 0.55, 6.36, 0.13, 2.45, 0.13);
  b.box(4.9, 1.3, 5.3, 0.06, 0.06, 2.1);
  for (let z = 4.5; z < 6.3; z += 0.17) b.box(4.9, 0.62, z, 0.035, 0.68, 0.035);
  b.pop();
  /* and our own porch */
  b.use(mat('plank'), '#8f8676');
  b.box(0, -0.12, 5.35, 10, 0.1, 2.3);
  b.use(white(), '#f0eadc');
  const posts = [-4.9, -2.7, -0.55, 1.75, 3.4, 4.9];
  for (const x of posts) b.box(x, -0.02, 6.36, 0.13, 2.5, 0.13);
  for (let i = 0; i < 5; i++) {
    if (i === 2) continue;
    const a = posts[i],
      c = posts[i + 1],
      n = Math.round((c - a) / 0.16);
    b.box((a + c) / 2, 0.76, 6.36, c - a, 0.06, 0.08);
    b.box((a + c) / 2, 0.1, 6.36, c - a, 0.05, 0.05);
    for (let j = 1; j < n; j++) b.box(a + ((c - a) * j) / n, 0.12, 6.36, 0.035, 0.66, 0.035);
  }
  b.box(0, 2.48, 5.35, 10.2, 0.16, 2.4);
  X.mailbox(b, 2.6, gy, 12.3, PI, 'Whitlock');
  X.pumpkin(b, 1.5, -0.02, 6.0, 0.16);
  /* a hill behind the town with the station's mast on it, and the far shore in front */
  X.hills(w, 260, 26, '#2c2c40', -1.5, 1.5, -2, 5);
  X.hills(w, 150, 34, '#33303c', PI - 1.4, PI + 1.4, -3, 8);
  b.use(mat(null, { rough: 0.8, key: 'wire' }), '#0c0d0e');
  b.bar(-62, 14, -118, -62, 47, -118, 0.16, 5);
  const lk = lake(500, 260, { deep: '#2a3450', sky: '#7a5a70', low: '#c87a58', glit: '#ffb080', chop: 0.7 }),
    pl = new THREE.PlaneGeometry(500, 260, 1, 1);
  pl.rotateX(-PI / 2);
  pl.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(4).fill(9), 1));
  lk.geometry.dispose();
  lk.geometry = pl;
  lk.position.set(0, gy - 1.6, 160);
  w.scene.add(lk);
  b.build(w.scene);
  lit.build(w.scene);
  w.b = keep;
  dusk.push((k) => panes.color.setScalar(0.16 + 0.95 * smooth(0.2, 0.75, k)));
  dusk.push((k) => {
    const u = (lk.material as any).uniforms;
    u.uS.value.set('#8a6878').lerp(C('#141c30'), k);
    u.uL.value.set('#d88a5c').lerp(C('#2a2c44'), smooth(0.2, 1, k));
    u.uG.value.set('#ffb080').multiplyScalar(1 - smooth(0.3, 0.7, k));
  });
  // ---- lamps. Every honest one has moths
  const lamps: LightDef[] = [];
  const mk = (x: number, z: number, yaw: number, i = 60) => {
    const a = lampPost(w, x, z, yaw, { y: gy, on: false, i, tag: 'street' });
    lamps.push(a.l);
    return a.at;
  };
  const at = [mk(-9, 14.6, 0), mk(13, 14.6, 0), mk(-10.6, -17, PI / 2 + 0.5), mk(2.35, -38, PI)];
  /* the bulb over the back door of the Lanes */
  {
    const q = V(-6.6, gy + 2.72, -20.35),
      bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), glow('#ffc070', 7)),
      hl = halo('#ffae5c', 1.5, 0.8);
    bulb.position.copy(q);
    hl.position.copy(q);
    w.scene.add(bulb, hl);
    const l = w.light(q.x, q.y - 0.1, q.z + 0.3, '#ffb868', 14, 8, { mesh: bulb, halo: hl, tag: 'street', moths: true });
    l.on = false;
    lamps.push(l);
    at.push(q);
  }
  const mo = new Moths(at.length * 13, { size: 0.085, glow: 0.7, c: '#ffe2b0' }).centres(at, 13);
  w.scene.add(mo.mesh);
  /* two red lights on the mast, one breath apart */
  const red = [47, 33].map((y) => {
    const q = halo('#ff4a34', 3.4, 0.9);
    q.position.set(-62, y, -118);
    w.scene.add(q);
    return q;
  });
  let level = 0;
  w.ups.push((_, t) => red.forEach((q, i) => (q.material.opacity = level * clamp(0.5 + 0.9 * Math.sin(t * 1.6 - i * 1.4), 0, 1))));
  dusk.push((k) => {
    const on = k > 0.42;
    for (const l of lamps) l.on = on;
    mo.m.uniforms.uOn.value = smooth(0.42, 0.7, k);
    level = smooth(0.35, 0.8, k);
  });
  // ---- and the one that was never there. It has no moths, and it stands a little closer than a street lamp should
  const extra = lampPost(w, -4.2, -17.2, 0.12, { y: gy, i: 60, tag: 'extra', moths: false, col: '#ffc07a' });
  extra.show(false);
  w.phys.height = h0;
  return { dusk: (k: number) => dusk.forEach((f) => f(k)), extra, moths: mo };
}
