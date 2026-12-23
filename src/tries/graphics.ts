// The picture, one thing at a time: ?try=film, puddles, water, panes, moths, feet, surfaces, edges. Add &stay to walk about in it.
import * as THREE from 'three';
import type { Dir } from '../story/director';
import { E } from '../core/engine';
import { World, type Env } from '../core/world';
import { U, mat } from '../gfx/materials';
import { RECIPES } from '../gfx/textures';
import { STOCKS } from '../gfx/film';
import { Moths, motes } from '../gfx/fx';
import { lake } from '../gfx/sky';
import { pane, paperLantern, roomGlass, wetPane } from '../gfx/glass';
import { smooth } from '../core/util';
import { ui } from '../ui/ui';
import * as X from '../kit/ext';
import { parkedCar } from '../kit/cars';
const q = new URLSearchParams(location.search);
const NIGHT: Env = {
  sky: { top: '#0a1024', mid: '#1c2440', low: '#3a3448', stars: 0.7, cloud: 0.35, cloudCol: '#141a2a', cloudLit: '#3a3a50', moon: [-0.3, 0.3, 0.9] },
  fog: { c: '#20263a', sun: '#3a3f58', d: 0.0075, k: 0.045, y: 0, max: 0.93 },
  sun: { c: '#9cb4e4', i: 1.7, dir: [-0.4, 0.62, 0.6] },
  hemi: { s: '#6478a8', g: '#4a4038', i: 1.6 },
  env: 0.95,
  wind: 0.8,
  rim: '#30406a',
  amb: 'night',
  post: { stock: 'night', exposure: 1.28, bloom: 0.55, sat: 1.06, contrast: 1.06, shadow: '#70789a', high: '#94846c', vig: 0.5 },
};
const dirt = new THREE.Color('#8a7a5c');
/** a road by night with three lamps, a car and some boxes; the lake at its end if `shore` */
function street(o: Partial<Env> = {}, shore = false) {
  const w = new World(0),
    b = w.b;
  w.name = 'stage';
  w.env = { ...NIGHT, ...o };
  w.phys.height = (_x, z) => (shore ? -2.4 * smooth(10, 26, z) : 0);
  w.phys.bounds = [-24, -30, 24, 16];
  X.terrain(
    w,
    [-40, -40, 40, 60],
    1.6,
    () => mat('dirt'),
    () => dirt,
  );
  X.strip(w, [[0, -40], [0, shore ? 24 : 40]], 7, { m: mat('asphalt', { bump: 0.45 }), crown: 0.08 }); // prettier-ignore
  for (const [x, z, y] of [[-4.6, -8, 1.57], [4.6, 1, -1.57], [-4.6, 9, 1.57]]) X.streetLamp(w, x, z, y, { h: 4.1 }); // prettier-ignore
  parkedCar(b, 'sedan' as any, '#7a3a2c', 2.4, 0.08, -5, 0.04);
  b.use(mat('wood'), '#a8845a');
  b.box(-3, 0.05, 2.6, 0.7, 0.6, 0.7, { solid: true, rot: 0.3 } as any);
  b.box(-2.7, 0.65, 2.7, 0.4, 0.35, 0.5, { solid: true, rot: -0.2 } as any);
  if (shore) {
    X.dock(w, 4.8, 12, 0, 12);
    X.boat(b, 7.4, -0.55, 18, 0.7);
    const l = lake(90, 70, {
      deep: '#0a1a24',
      sky: '#2a3a54',
      low: '#4a4a5c',
      glit: '#8aa4d0',
      chop: 0.5,
      lamps: [
        [-20, 3, 70, 2.2, 1.3, 0.6],
        [16, 4, 76, 1.8, 1.6, 1.1],
      ],
    });
    l.fit(0, -0.55, 44, w.phys.height);
    w.scene.add(l);
    w.obj.lake = l;
  }
  return w;
}
/** the geometry is only made when everything has been laid out */
const built = (w: World) => (w.b.build(w.scene), w);
const still = (from: number[], look: number[], fov = 46, o: any = {}) => {
  E.cine = true;
  void E.move({ from, look, fov, dur: 999, hand: 0, ...o });
};
/** either look at it for a while, or walk about in it */
async function end(s: Dir, t: number) {
  if (!q.has('stay')) return s.wait(t);
  E.cine = false;
  E.shot = null as any;
  if (!E.player.a) s.play(s.actor('june', [0, -3], 0));
  await s.until(() => false);
}
/** the same corner on every film, two seconds each. &film=night for one of them */
async function film(s: Dir) {
  await s.level(() => built(street({ wet: 0.3 })));
  s.actor('june', [-1.3, -2.2], 2.6);
  s.actor('ray', [-2.1, -3.1], 1.5);
  still([0.8, 1.6, -5.2], [-1.9, 1.25, -1.6], 44);
  await s.fadeIn(0.2);
  for (const k of q.get('film')?.split(',') || Object.keys(STOCKS)) {
    E.grade({ ...NIGHT.post, stock: k });
    ui.note(k);
    await s.wait(2);
  }
  E.grade({ ...NIGHT.post });
  E.tape = 1;
  ui.note('tape');
  await s.wait(3);
  E.tape = 0;
  ui.noteOff();
  await end(s, 0.5);
}
/** dry, damp, wet, raining. &wet=0.5 for one of them */
async function puddles(s: Dir) {
  const w = await s.level(() => built(street({ wet: 0.35 })));
  s.actor('june', [-1.2, 0.4], 0.4);
  const rain = motes(700, [13, 9, 13], { c: '#a8bcd8', size: 0.03, vel: [0.6, -9, 0.3], swirl: 0, kind: 'rain', op: 0.6 });
  w.scene.add(rain);
  rain.visible = false;
  w.ups.push(() => rain.follow(E.cam));
  still([-0.6, 1.5, -12], [0, 0.9, 2], 48);
  await s.fadeIn(0.2);
  for (const k of q.has('wet') ? [+q.get('wet')!] : [0.35, 0.6, 0.9]) {
    U.uWet.value = w.env.wet = k;
    rain.visible = k > 0.8;
    await s.wait(3);
  }
  await end(s, 0.5);
}
/** the lake with a pier, a boat, rings, and from the fourth second on northern lights */
async function water(s: Dir) {
  const w = await s.level(() => built(street({ wet: 0.15, hemi: { s: '#4a5c8a', g: '#2c2c30', i: 1.4 } }, true)));
  s.actor('wren', [1.4, 11.2], 0.2);
  still([-1.6, 1.6, 6.5], [1.6, 0.6, 24], 50);
  await s.fadeIn(0.2);
  w.obj.lake.ring(1, 20, 1);
  await s.wait(3);
  for (let k = 0; k <= 1; k += 0.05) {
    E.sky.aurora(k);
    await s.wait(0.15);
  }
  await end(s, 3);
}
/** windows with rooms behind them, a shop, a pane in the rain, and paper lanterns */
async function panes(s: Dir) {
  await s.level(() => {
    const w = street({ wet: 0.5 }),
      b = w.b;
    b.use(mat('brick'), '#c8a890');
    b.box(-9.2, 0, 2, 0.4, 5.6, 18, { solid: true } as any);
    b.push()
      .t(-8.96, 0, 2)
      .ry(Math.PI / 2);
    const g = [roomGlass(), roomGlass({ curtain: '#a8653a' }), roomGlass({ curtain: '#4a6a72', c: '#ffd9a0' }), roomGlass({ i: 0.9, c: '#cfe4ff' })];
    for (let i = 0; i < 5; i++) {
      b.use(g[i % 4]);
      pane(b, -7 + i * 3.5, 4.3, 0, 1.2, 1.5, 11 + i * 7);
      b.use(mat('wood'), '#e4dcc8');
      b.box(-7 + i * 3.5, 3.5, 0.01, 1.4, 0.06, 0.12);
      b.box(-7 + i * 3.5, 3.55, 0.01, 0.05, 1.5, 0.04);
    }
    b.use(roomGlass({ shop: true, i: 1.6 }));
    pane(b, -4.2, 1.55, 0, 3.4, 1.9, 5);
    pane(b, 1.2, 1.55, 0, 3.4, 1.9, 23);
    b.use(roomGlass({ curtain: '#8a4a3a' }));
    pane(b, 5.6, 1.6, 0, 1.3, 1.5, 40);
    b.use(wetPane());
    b.pic(5.6, 1.6, 0.012, 1.3, 1.5);
    b.pop();
    const n = 14,
      im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 18, 14), paperLantern({ on: true }), n),
      m = new THREE.Matrix4(),
      on = new Float32Array(n),
      c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      im.setMatrixAt(i, m.makeTranslation(-6.4 + i * 0.75, 3.1 - 0.5 * Math.sin((i / (n - 1)) * Math.PI), -1.5));
      im.setColorAt(i, c.set(['#ffffff', '#ffb0a0', '#ffe0a0', '#c8e0c0'][i % 4]));
      on[i] = i % 5 === 4 ? 0 : 1;
    }
    im.geometry.setAttribute('aOn', new THREE.InstancedBufferAttribute(on, 1));
    im.frustumCulled = false;
    w.scene.add(im);
    w.ups.push(() => (U.uRain.value = 0.5));
    return built(w);
  });
  still([-2.2, 1.65, -3.6], [-9, 2.3, 1.6], 58);
  await s.fadeIn(0.2);
  await s.wait(3);
  still([-6.9, 1.6, 3.2], [-9, 1.6, -0.6], 50);
  await s.wait(3);
  still([-7.7, 1.65, -3.2], [-9, 1.65, -4.1], 50);
  await end(s, 3);
}
/** moths round three lamps: near, across the street, and far down the road */
async function moths(s: Dir) {
  await s.level(() => {
    const w = street({}),
      at = w.lights.map((l) => l.p.clone());
    at.push(new THREE.Vector3(3, 4, 34), new THREE.Vector3(-3, 4, 60));
    for (const [x, z] of [[4.6, 34], [-4.6, 60]]) X.streetLamp(w, x, z, x > 0 ? -1.57 : 1.57); // prettier-ignore
    w.scene.add(new Moths(at.length * 26, { size: 0.055, glow: 0.7, c: '#ffe2b0' }).centres(at, 26).mesh);
    return built(w);
  });
  still([-1.6, 1.6, -9.6], [-1, 3, 6], 50);
  await s.fadeIn(0.2);
  await s.wait(3);
  const p = E.world!.lights[0].p;
  still([p.x + 1.5, p.y - 0.4, p.z - 1.2], [p.x, p.y, p.z], 40);
  await end(s, 3);
}
/** she walks from lamp to lamp: one shadow at a time, soft patches under everything, breath */
async function feet(s: Dir) {
  await s.level(() => built(street({ cold: 1, wet: 0.2 })));
  const a = s.actor('june', [-1.6, -9], 0);
  still([1.6, 1.3, -13], [-1.2, 0.9, 0], 46);
  await s.fadeIn(0.2);
  await s.walk(a, [-1.2, 0]);
  await s.walk(a, [-1.6, 6]);
  await end(s, 2);
}
/** two meters of everything there is a painted surface for, in low light from the left */
async function surfaces(s: Dir) {
  const k = q.get('k')?.split(',') || Object.keys(RECIPES),
    C = 7;
  await s.level(() => {
    const w = new World(0);
    w.name = 'surfaces';
    w.env = {
      bg: '#101214',
      fog: { c: '#101214', d: 0 },
      hemi: { s: '#b8c4d8', g: '#6a5a4a', i: 0.8 },
      sun: { c: '#ffe8c8', i: 3.2, dir: [-0.8, 0.5, 0.6] },
      post: { vig: 0.1 },
    };
    k.forEach((n, i) => {
      const g = new THREE.PlaneGeometry(1.94, 1.94),
        m = mat(n, { vc: false }),
        u = g.attributes.uv,
        t = (m as any).tile;
      for (let j = 0; j < u.count; j++) u.setXY(j, (u.getX(j) * 2) / t, (u.getY(j) * 2) / t);
      const p = new THREE.Mesh(g, m);
      p.position.set((i % C) * 2, -Math.floor(i / C) * 2, 0);
      w.scene.add(p);
    });
    return w;
  });
  const y = -(Math.ceil(k.length / C) - 1);
  still([C - 1, y, 22], [C - 1, y, 0], (2 * Math.atan(((-y + 1) * 1.05) / 22) * 180) / Math.PI);
  await s.fadeIn(0.2);
  await end(s, 2);
}
/** paint that has come off where things are touched: a tool chest, a bench, a crate, and a bench that is looked after */
async function edges(s: Dir) {
  await s.level(() => {
    const w = street({}),
      b = w.b;
    b.use(mat('metal'), '#8a2a20');
    b.box(-3.4, 0.06, -3, 0.9, 0.42, 0.45, { r: 0.02, solid: true } as any);
    b.box(-3.4, 0.49, -3, 0.92, 0.12, 0.47, { r: 0.02 });
    b.use(mat('metal'), '#3e5a4a');
    b.box(-2.3, 0.06, -2.8, 0.5, 0.9, 0.5, { r: 0.03, solid: true } as any);
    b.use(mat('wood'), '#dcd4c0');
    b.box(-3.2, 0.42, -1.5, 1.6, 0.06, 0.42, { r: 0.018, solid: true } as any);
    for (const x of [-3.9, -2.5]) b.box(x, 0.05, -1.5, 0.07, 0.38, 0.38, { r: 0.014 });
    b.use(mat('board'), '#b09a78');
    b.box(-1.5, 0.06, -1.6, 0.6, 0.5, 0.6, { r: 0.015, solid: true } as any);
    b.use(mat('wood', { rough: 0.5 }), '#6a3a22');
    b.box(-1.5, 0.56, -1.6, 0.5, 0.08, 0.5, { r: 0.02 });
    return built(w);
  });
  still([-1.2, 1.35, -5], [-2.7, 0.35, -2], 44);
  await s.fadeIn(0.2);
  await end(s, 3);
}
export const tries = { film, puddles, water, panes, moths, feet, surfaces, edges };
