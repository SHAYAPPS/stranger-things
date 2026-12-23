// Pelto's Drive-In, on the bluff west of the harbor. The road is behind you (-z), the field goes down to a screen with its back to the lake (+z).
// 'wed': Wednesday, just after dark, closed for the season, no power, no moon. 'sun': the Sunday after, when somebody throws the switch.
// 'day': the same place at noon, with a gull on every post.
import * as THREE from 'three';
import { E } from '../core/engine';
import { World, type Env } from '../core/world';
import { clamp, damp, fbm, PI, rng, smooth, V } from '../core/util';
import { Builder } from '../gfx/builder';
import { halo, mist, motes } from '../gfx/fx';
import { glow, mat } from '../gfx/materials';
import { lake } from '../gfx/sky';
import { parkedCar } from '../kit/cars';
import type { Day } from '../kit/current';
import * as X from '../kit/ext';
import { loon } from '../kit/landmarks';
import { Flora } from '../kit/flora';
import { beam, lamp, lean } from './cinema/beam';
import { Show } from './cinema/film';
import { bigSign, fences, land, playground, posts, wallysSeat, type Field, type Gate, type Play } from './drivein/field';
import { houses, inBar, inBooth, type Houses } from './drivein/houses';
import { BAR, BOOTH, FENCE_Z, GAP, ground, HANG, HUT, IN, PADS, polar, POSTS, ROAD_Z, ROWS, SCREEN, TRAIL, WALL_Z, WATER, WAY } from './drivein/plan'; // prettier-ignore
import { bigScreen, tower, type Tower } from './drivein/screen';
export { bigScreen, HANG, POSTS, ROWS, SCREEN, TRAIL, WAY };
export type DriveV = 'wed' | 'sun' | 'day';
const ENV: Record<DriveV, Env> = {
  /* no moon: it is a thin one, and it is not up before midnight. What light there is comes down from the sky, and the big white board keeps most of it */
  wed: {
    sky: {
      top: '#0a142a',
      mid: '#1a3048',
      low: '#3c5660',
      stars: 1,
      cloud: 0.34,
      cloudCol: '#0e1a28',
      cloudLit: '#5a4648',
      sun: [-0.78, -0.09, 0.62],
      sunCol: '#c8703c',
      sunSize: 0,
    },
    fog: { c: '#1b2b38', sun: '#4e4644', d: 0.0072, k: 0.05, y: 0, max: 0.93 },
    sun: { c: '#8fb2dc', i: 1.45, dir: [-0.3, 0.6, -0.74] },
    hemi: { s: '#4c6a92', g: '#2c2c24', i: 1.9 },
    env: 0.7,
    wind: 1.0,
    wet: 0.15,
    rim: '#2a4262',
    amb: 'drivein',
    post: { exposure: 1.24, bloom: 0.55, sat: 1.0, shadow: '#6c7c90', high: '#8a8274', vig: 0.55 },
  },
  sun: {
    sky: { top: '#060d1e', mid: '#122136', low: '#24384a', stars: 0.8, cloud: 0.3, cloudCol: '#0c1522', cloudLit: '#24384c' },
    fog: { c: '#182634', sun: '#2c4254', d: 0.0075, k: 0.05, y: 0, max: 0.93 },
    sun: { c: '#86a8d4', i: 0.7, dir: [-0.3, 0.6, -0.74] },
    hemi: { s: '#435f84', g: '#2a2822', i: 1.6 },
    env: 0.6,
    wind: 0.8,
    wet: 0.1,
    rim: '#2a3e5c',
    amb: 'drivein',
    post: { exposure: 1.18, bloom: 0.62, sat: 1.04, shadow: '#6c7a90', high: '#8c8472', vig: 0.5 },
  },
  day: {
    sky: { top: '#7f929e', mid: '#b6bebe', low: '#d6d2c6', cloud: 1, cloudCol: '#8e989a', cloudLit: '#dadad2' },
    fog: { c: '#a8b0ae', d: 0.0055, k: 0.05, y: 0, max: 0.9 },
    sun: { c: '#ece8dc', i: 1.9, dir: [0.45, 0.72, -0.4] },
    hemi: { s: '#c4d0d4', g: '#746c56', i: 1.3 },
    env: 0.7,
    wind: 1.2,
    wet: 0.1,
    rim: '#28343a',
    amb: 'shore',
    post: { exposure: 0.94, sat: 0.94, contrast: 1.05, shadow: '#78848a', high: '#8c8678', vig: 0.36 },
  },
};
export interface Cam {
  from: [number, number, number];
  look: [number, number, number];
  fov: number;
}
/** what `w.obj` holds in this level */
export interface Drive {
  gate: Gate;
  field: Field;
  play: Play;
  houses: Houses;
  tower: Tower;
  /** what is on the big screen while it is lit. Pictures: cinema/film.ts */
  show: Show;
  /** pull the switch: hut, booth, snack bar, sign, the lamps on the posts row by row, and in the end the screen. Resolves when everything is burning */
  power(on: boolean, quick?: boolean): Promise<void>;
  /** the light that stands on the water. `want` 0 to 1; `blink` puts it out for a moment, as if it had heard something */
  water: { want: number; k: number; p: THREE.Vector3; blink(): void };
  trail: string[];
  cams: Record<string, Cam>;
}
/** the lake comes as twenty-five thousand squares, all of them level. They matter along the beach, where it gets shallow; further out, large ones do */
function coarse(m: THREE.Mesh, N = 160, near = 16, step = 8) {
  const ix: number[] = [],
    at_ = (i: number, j: number) => j * (N + 1) + i,
    sq = (i: number, j: number, d: number) => ix.push(at_(i, j), at_(i, j + d), at_(i + d, j), at_(i, j + d), at_(i + d, j + d), at_(i + d, j));
  for (let j = 0; j < N; j += j < near ? 1 : step) {
    const d = j < near ? 1 : step;
    for (let i = 0; i < N; i += d) sq(i, j, d);
  }
  m.geometry.setIndex(ix);
}
export function drivein(v: DriveV = 'wed'): World {
  const w = new World(),
    b = w.b,
    day = v === 'day',
    cal: Day = v === 'sun' ? 'sun' : 'wed',
    few = lean();
  w.name = 'drivein';
  w.env = ENV[v];
  w.phys.height = ground;
  w.phys.bounds = [-39.3, -56.4, 39.3, 55.2];
  const g = new THREE.Group();
  w.scene.add(g);
  /* ---- the field and what stands in it */
  land(w);
  const gate = fences(w),
    sg = bigSign(w),
    field = posts(w),
    play = playground(w),
    H = houses(w, cal);
  wallysSeat(w);
  /* he is there, and it is a nice day */
  if (v !== 'wed') (H.booth.snap(1.45), H.bar.snap(1.45));
  const show = new Show();
  show.cast(null);
  const lit = lamp(show);
  const T = tower(w, ground(SCREEN.x, SCREEN.z), show, g);
  T.owl.at = () => E.player.pos;
  /* ---- underfoot */
  const worn = w.obj.worn as (x: number, z: number) => number;
  w.surf = (x, z) =>
    Math.abs(z - ROAD_Z) < 3.1
      ? 'road'
      : z > 51.5
        ? ground(x, z) < WATER + 0.1
          ? 'water'
          : 'gravel'
        : (x > 8 && x < 13 && z < -36) || worn(x, z) > 0.45
          ? 'dirt'
          : 'grass';
  w.zone('booth', [BOOTH.x - BOOTH.w / 2, BOOTH.z - BOOTH.d / 2, BOOTH.x + BOOTH.w / 2, BOOTH.z + BOOTH.d / 2], { surf: 'planks', y1: 8 });
  w.zone('bar', [BAR.x - BAR.d / 2, BAR.z - BAR.w / 2, BAR.x + BAR.d / 2, BAR.z + BAR.w / 2], { surf: 'lino', y1: 8 });
  /* ---- the lake, the hills on the other side of it, and three lamps that are somebody's */
  const LP = V(-26, WATER + 3.7, 86);
  const L = { wed: { deep: '#060e18', sky: '#122234', low: '#3a4a52', glit: '#b87848' }, sun: { deep: '#050b14', sky: '#0e1a2a', low: '#1e2e3a', glit: '#000000' }, day: { deep: '#4a5c60', sky: '#b4bcbc', low: '#d4d0c4', glit: '#ffffff' } }[v]; // prettier-ignore
  const far: number[][] = day
    ? []
    : [
        [128, 3, 216, 0.8, 0.56, 0.3],
        [142, 4.5, 209, 0.8, 0.56, 0.3],
        [171, 3, 190, 0.6, 0.4, 0.2],
      ];
  const lk = lake(620, 420, { ...L, chop: day ? 1.3 : 0.85, lamps: [...far, [LP.x, LP.y, LP.z, 0, 0, 0]] });
  lk.fit(0, WATER, 258, ground);
  coarse(lk);
  w.scene.add(lk);
  const hc = day ? '#8a9898' : v === 'wed' ? '#101d2a' : '#0b1520';
  X.hills(w, 270, 24, hc, -1.5, 1.5, WATER - 2, 5);
  X.hills(w, 215, 12, new THREE.Color(hc).multiplyScalar(0.8).getStyle(), -1.3, 1.3, WATER - 2, 11);
  for (const [x, y, z] of far) {
    const h = halo('#ffce88', 3.4, 0.8);
    h.position.set(x, y, z);
    w.scene.add(h);
  }
  /* ---- a light on the water: no post under it, no moth round it. It is not here by accident, and it is not here by itself */
  const wl = { want: 0, k: 0, p: LP, blink: () => void (wb = 1.6) };
  let wb = 0;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), glow('#ffd9a0', 9)),
    h1 = halo('#ffc988', 7.5, 0.95),
    h2 = halo('#ff9f4c', 26, 0.32);
  for (const m of [bulb, h1, h2]) {
    m.position.copy(LP);
    m.visible = false;
    w.scene.add(m);
  }
  const lc = (lk.material as THREE.ShaderMaterial).uniforms.uLC.value[far.length] as THREE.Color;
  /* ---- trees, dead weeds, leaves that came over the fence */
  const f = new Flora(w),
    r = rng(57);
  /* it is one field: few big patches cost less than many small ones */
  f.cell = 76;
  for (let i = 0; i < 128; i++) {
    if (few && i % 3 === 2) continue;
    const s = i % 2 ? 1 : -1,
      top = i > 86,
      x = top ? r.s() * 62 : s * r.r(43.5, 62),
      z = top ? r.r(-76, -60) : r.r(-56, 41);
    const k = r();
    if (k < 0.56) f.pine(x, z, { h: r.r(9, 17), seed: i });
    else if (k < 0.84) f.birch(x, z, { h: r.r(7, 11), seed: i, bare: r() < 0.5 });
    else f.maple(x, z, { h: r.r(7, 10), seed: i });
  }
  /* one birch inside the fence. He could never do it */
  f.birch(27.5, -28, { h: 9.5, seed: 71 });
  b.solid(27.5, ground(27.5, -28), -28, 0.4, 5, 0.4, { nocam: true });
  const near = (x: number, z: number) => PADS.some(([cx, cz, pw, pd]) => Math.abs(x - cx) < pw / 2 && Math.abs(z - cz) < pd / 2),
    bare = (x: number, z: number) =>
      worn(x, z) > 0.32 || near(x, z) || z < -49.4 || (Math.abs(x - 10.5) < 2.4 && z < -36) || (Math.abs(x + 14.7) < 2.2 && z < -36),
    straw = ['#b89c62', '#a58a56', '#c8ac74', '#8f7a50', '#9c8a62'];
  f.grass([-41, -49, 41, 50], 7600, (x, z) => bare(x, z), straw, 0.4);
  f.grass([-41, -49, 41, 51], 1500, (x, z) => bare(x, z) || fbm(x * 0.1, z * 0.1 + 4, 3) < 0.52, ['#a8925e', '#8c7850', '#bca470'], 0.62, 'weed');
  f.grass([-41, 44.5, 41, 47.6], 420, (x) => x > GAP.x0 + 0.5 && x < GAP.x1 - 0.5, straw, 0.78, 'weed');
  f.grass([-41, -49.4, 41, -46.6], 420, (x) => (x > -18 && x < -11.5) || (x > 7 && x < 14), straw, 0.7, 'weed');
  f.litter([-38, -48, 38, 44], 420, (x, z) => near(x, z));
  f.done();
  /* poles along the road, and the wire that has nothing in it */
  const pl = [-52, -17, 21, 57].map((x, i) => X.pole(w, x, -49.7 - 0.4 * (i % 2), 0.03 - 0.03 * (i % 3)));
  for (let i = 0; i < 3; i++) X.wires(w, pl[i], pl[i + 1], 0.9);
  /* ---- mist over the water, leaves in the air */
  if (!day) w.scene.add(mist(12, [-46, 50, 46, 78], WATER + 0.7, 17, v === 'wed' ? '#4e6a7c' : '#44586c', 0.1, 6));
  if (E.q.dens > 0.4) {
    const lf = motes(70, [24, 8, 24], {
      c: '#b8863a',
      size: 0.08,
      vel: [0.75, -0.45, -0.2],
      swirl: 0.8,
      kind: 'leaf',
      op: day ? 0.9 : 0.3,
    } as never) as unknown as THREE.Object3D & { follow?: (o: THREE.Object3D) => void };
    w.scene.add(lf);
    w.ups.push(() => lf.follow?.(E.cam));
  }
  if (day) gulls(w);
  /* ---- Wednesday: somebody at the end of row F has not heard that it is closed */
  const duane = new THREE.Group();
  if (v === 'wed') {
    const q = new Builder(),
      p = duaneAt();
    loon(q, 0, 0, 0, 0, 1);
    q.build(duane);
    duane.position.copy(p);
    duane.rotation.y = Math.atan2(SCREEN.x - p.x, SCREEN.z - p.z);
    w.scene.add(duane);
  }
  w.obj.duane = duane;
  /* ---- Sunday: two cars that have not stood next to each other since spring */
  if (v === 'sun') {
    const c1 = polar(ROWS[2].r + 0.6, 0.05),
      c2 = polar(ROWS[2].r + 0.6, -0.035);
    parkedCar(b, 'wagon', '#7a5a38', c1[0], ground(...c1) + 0.02, c1[1], 0.05 * -1, { dirty: 1 });
    parkedCar(b, 'hatch', '#c8a23c', c2[0], ground(...c2) + 0.02, c2[1], 0.035);
    b.solid(c1[0], ground(...c1), c1[1], 1.9, 1.4, 5.1, { nocam: true });
    b.solid(c2[0], ground(...c2), c2[1], 1.7, 1.3, 3.9, { nocam: true });
  }
  /* ---- the way of the light from the booth to the screen */
  const by = SCREEN.up + ground(SCREEN.x, SCREEN.z);
  const bm = beam(lit, { lens: H.lens.clone(), x: SCREEN.x, y: by, w: SCREEN.w, h: SCREEN.h, z: SCREEN.z, k: 1.5, steps: 10 });
  bm.visible = false;
  w.scene.add(bm);
  lit.uniforms.uShOn.value = 0;
  let arc = 0,
    arcK = 0,
    keyOn = false;
  let seq: [number, () => void][] = [],
    clock = 0;
  const D: Drive = {
    gate,
    field,
    play,
    houses: H,
    tower: T,
    show,
    water: wl,
    trail: TRAIL,
    cams: {},
    power(on, quick) {
      const S: [number, () => void][] = [];
      H.lever.k = on ? 1 : 0;
      if (on) {
        S.push(
          [0.5, () => w.setLights('booth', true)],
          [1.2, () => w.setLights('hut', true)],
          [1.5, () => w.setLights('bar', true)],
          [2.1, () => (sg.light.on = true)],
        );
        ['F', 'E', 'D', 'C', 'B', 'A', ''].forEach((q, i) => S.push([2.7 + i * 0.42, () => field.lamps(q, true)]));
        S.push([5.8, () => (H.sheet(false), (H.turn = 1), (arc = 1))], [6.6, () => (T.want = 1)]);
      } else
        S.push(
          [0, () => ['booth', 'hut', 'bar', 'sign'].forEach((q) => w.setLights(q, false))],
          [0.05, () => (field.lamps(null, false), (T.want = 0), (arc = 0), (H.turn = 0))],
        );
      seq = [];
      if (quick) {
        for (const [, f] of S) f();
        T.k = T.want;
        arcK = arc;
        return Promise.resolve();
      }
      clock = 0;
      return new Promise((res) => (seq = [...S, [on ? 8 : 1, res]]));
    },
  };
  w.ups.push((dt, t) => {
    clock += dt;
    while (seq.length && seq[0][0] <= clock) seq.shift()![1]();
    show.up(dt);
    lit.up();
    T.up(dt, t);
    arcK = damp(arcK, arc, 3, dt);
    bm.visible = arcK > 0.01;
    (bm.material as THREE.ShaderMaterial).uniforms.uK.value = 1.5 * arcK;
    /* the screen is a lamp of two hundred and forty square metres, and everybody who gets up in front of it has a shadow as long as the field. A lamp
       that size does not fade the way a bulb does, so this one is told to fade more slowly for as long as we are here */
    const K = E.pool?.key;
    if (K && E.world === w && (T.k > 0.01 || keyOn)) {
      if (!keyOn) {
        const was = K.decay;
        w.disposables.push({ dispose: () => ((K.decay = was), (K.shadow.autoUpdate = false)) });
        keyOn = true;
        K.decay = 1;
        K.distance = 130;
        K.angle = 1.02;
        K.position.set(SCREEN.x, by + SCREEN.h * 0.42, SCREEN.z - 0.7);
        K.target.position.set(SCREEN.x, 4, -14);
      }
      K.shadow.autoUpdate = T.k > 0.01;
      /* next to that, nobody can tell whether the shadows of the sky are a minute old: they are drawn once more, and then they stay */
      const S = E.pool.sun.shadow,
        still = T.k > 0.4;
      if (S.autoUpdate === still) {
        S.autoUpdate = !still;
        S.needsUpdate = true;
      }
      K.color.copy(show.col);
      K.intensity = 115 * T.k * (0.1 + 0.9 * show.lum);
    }
    /* the light on the water */
    wb = Math.max(0, wb - dt);
    wl.k = damp(wl.k, wb > 0 ? 0 : wl.want, wb > 0 ? 14 : 1.1, dt);
    const on = wl.k > 0.004,
      fl = wl.k * (0.96 + 0.04 * Math.sin(t * 2.1));
    bulb.visible = h1.visible = h2.visible = on;
    if (on) {
      (bulb.material as THREE.MeshBasicMaterial).color.set('#ffd9a0').multiplyScalar(9 * fl);
      h1.material.opacity = 0.95 * fl;
      h2.material.opacity = 0.32 * fl;
    }
    lc.setRGB(2.6 * fl, 1.75 * fl, 0.9 * fl);
    /* an owl's eyes, when the flashlight finds them */
    const tc = E.pool?.torch,
      o = T.owl;
    let sh = 0;
    if (tc && tc.intensity > 0.5 && !o.gone) {
      const q = o.p
          .clone()
          .setY(o.p.y + 0.5)
          .sub(tc.position),
        ds = q.length();
      sh = smooth(0.9, 0.985, q.normalize().dot(tc.target.position.clone().sub(tc.position).normalize())) * clamp(60 / Math.max(ds, 12));
    }
    o.shine = damp(o.shine, Math.min(1, sh), 5, dt);
  });
  indoors(w);
  places(w, D.cams);
  Object.assign(w.obj, D);
  if (v === 'sun') void D.power(true, true);
  w.build();
  return w;
}
/** beside the last speaker of row F, where a car would stand */
const duaneAt = () => {
  const [x, , z] = POSTS.find((p) => p.id === 'F8')!.p;
  return V(x + 0.9, ground(x + 0.9, z + 0.35), z + 0.35);
};
/** the sky does not get into a hut with two holes in it */
function indoors(w: World) {
  const box = [
    [BOOTH.x - BOOTH.w / 2, BOOTH.z - BOOTH.d / 2, BOOTH.x + BOOTH.w / 2, BOOTH.z + BOOTH.d / 2, 0.42],
    [BAR.x - BAR.d / 2, BAR.z - BAR.w / 2, BAR.x + BAR.d / 2, BAR.z + BAR.w / 2, 0.6],
  ];
  let k = 1,
    hi = -1,
    ei = 0;
  w.ups.push((dt) => {
    if (E.world !== w || !E.pool) return;
    if (hi < 0) ((hi = E.pool.hemi.intensity), (ei = w.scene.environmentIntensity));
    const c = E.cam.position,
      q = box.find((b) => c.x > b[0] && c.x < b[2] && c.z > b[1] && c.z < b[3] && c.y < 8),
      n = damp(k, q ? q[4] : 1, 5, dt);
    if (Math.abs(n - k) < 1e-5) return;
    k = n;
    E.pool.hemi.intensity = hi * k;
    w.scene.environmentIntensity = ei * k * k;
  });
}
/** in daylight every post has somebody on it, and they are all watching the screen. Nothing is on */
function gulls(w: World) {
  const b = new Builder(),
    white = mat(null, { rough: 0.9, key: 'digull' });
  b.use(white, '#eeeee8');
  b.push().t(0, 0.17, 0).rx(0.16);
  b.sphere(0, 0, 0, 0.075, 0.08, 0.17, 12, 8);
  b.pop();
  b.sphere(0, 0.285, 0.12, 0.048, 0.05, 0.055, 10, 8);
  b.use(white, '#9aa2a6');
  for (const s of [1, -1])
    b.push()
      .t(s * 0.05, 0.195, -0.05)
      .rx(0.12)
      .sphere(0, 0, 0, 0.036, 0.055, 0.19, 8, 6)
      .pop();
  b.use(white, '#d8a23a').box(0, 0.27, 0.19, 0.018, 0.018, 0.07);
  for (const s of [1, -1]) b.bar(s * 0.025, 0, 0.02, s * 0.025, 0.1, 0.0, 0.006, 4);
  b.use(white, '#1a1a18');
  for (const s of [1, -1]) b.sphere(s * 0.042, 0.297, 0.145, 0.008, 0.008, 0.008, 5, 4);
  const m = new THREE.InstancedMesh(b.merged(), white, POSTS.length),
    M = new THREE.Matrix4(),
    r = rng(12),
    yaw = POSTS.map((p) => Math.atan2(SCREEN.x - p.p[0], SCREEN.z - p.p[2]) + r.s() * 0.09);
  /* one of them is looking at you */
  POSTS.forEach((p, i) => m.setMatrixAt(i, M.makeRotationY(p.id === 'C4' ? yaw[i] + PI : yaw[i]).setPosition(p.p[0], p.p[1] + 1.29, p.p[2])));
  m.castShadow = true;
  m.frustumCulled = false;
  w.scene.add(m);
}
/** every place somebody can stand, sit or look from */
function places(w: World, cams: Record<string, Cam>) {
  const m = (n: string, x: number, z: number, yaw: number, y?: number) => w.mark(n, x, z, yaw, y ?? ground(x, z)),
    into = (n: string, p: THREE.Vector3, yaw: number) => w.mark(n, p.x, p.z, yaw, p.y),
    cam = (n: string, from: [number, number, number], look: [number, number, number], fov = 50) => {
      const y = (p: number[]): [number, number, number] => [p[0], ground(p[0], p[2]) + p[1], p[2]];
      cams[n] = { from: y(from), look: y(look), fov };
    };
  const gx = (IN.x0 + IN.x1) / 2;
  /* ---- the road, and the way in */
  m('start', gx, ROAD_Z + 1.4, 0);
  m('truck', 18.5, ROAD_Z + 1.6, PI / 2);
  m('sign', 6.2, ROAD_Z + 0.4, -0.7);
  m('gate', gx, WALL_Z + 1.4, 0);
  m('knot', 22.5, WALL_Z - 1.0, 0);
  m('hut', HUT.x - 2.1, HUT.z, PI / 2);
  m('hut.bell', HUT.x - 1.75, HUT.z - 0.8, PI / 2);
  /* ---- the rows: standing in the lane behind each, looking at the picture */
  ROWS.forEach((q, i) => {
    for (const s of [0, 1, -1]) {
      const a = s ? s * 0.16 : i > 1 && i < 5 ? 0.075 : 0,
        [x, z] = polar(q.r + 5.1, a);
      m('row.' + q.l + (s ? (s > 0 ? '1' : '2') : ''), x, z, Math.atan2(SCREEN.x - x, SCREEN.z - z));
    }
  });
  /* ---- every post: in front of its speaker, ear to it */
  for (const p of POSTS) m('post.' + p.id, p.p[0] + Math.sin(p.yaw) * 0.85, p.p[2] + Math.cos(p.yaw) * 0.85, p.yaw + PI);
  /* his place in row F, where the picture and the lake fit into one windshield. Nobody has parked there for two years */
  const f5 = polar(66 + 0.4, (((8 - 1) / 2 - 2.5) * 6.8) / 66);
  m('theirs', f5[0], f5[1], Math.atan2(-f5[0], SCREEN.z - f5[1]));
  /* low on the hump behind the booth, where there is no post and nobody has ever parked */
  m('notebook', 1.3, SCREEN.z - 57.2, 0.8);
  const dp = duaneAt();
  w.mark('loon', dp.x, dp.z, Math.atan2(SCREEN.x - dp.x, SCREEN.z - dp.z), dp.y);
  /* ---- the booth */
  into('booth.door', inBooth(3.3, 0, 0.4), -PI / 2);
  into('booth', inBooth(0.9, 0, -0.1), -PI / 2);
  into('booth.machine', inBooth(0.25, 0, 0.75), -PI / 2);
  into('booth.port', inBooth(0.52, 0, 1.0), 0);
  into('booth.stool.seat', inBooth(0.52, 0.76, 1.52), 0);
  into('booth.bench', inBooth(-1.12, 0, -0.45), -PI / 2);
  into('booth.nest', inBooth(-0.95, 0, -1.1), -PI / 2);
  into('booth.lever', inBooth(1.35, 0, -0.82), PI / 2);
  into('booth.phone', inBooth(1.45, 0, -1.3), PI / 2);
  into('booth.heights', inBooth(1.35, 0, 1.0), PI / 2);
  into('booth.stove', inBooth(1.0, 0, -1.3), 2.3);
  into('booth.chair', inBooth(0.7, 0, -1.05), 0.5);
  into('booth.chair.seat', inBooth(0.42, 0.47, -1.6), 0.5);
  /* ---- the snack bar */
  into('bar.door', inBar(0, 0, 4.3), -PI / 2);
  into('bar', inBar(0, 0, 1.6), -PI / 2);
  into('bar.counter', inBar(-0.9, 0, -0.75), -PI / 2);
  into('bar.till', inBar(0.6, 0, -0.75), -PI / 2);
  into('bar.behind', inBar(-0.6, 0, -2.3), PI / 2);
  into('bar.wall', inBar(-4.4, 0, -0.5), 0);
  into('bar.wall2', inBar(-3.4, 0, 0.35), 0.35);
  into('bar.aprons', inBar(2.7, 0, -2.2), -PI / 2);
  into('bar.lost', inBar(4.2, 0, -0.2), PI);
  into('bar.speakers', inBar(4.35, 0, -2.3), PI);
  into('bar.window', inBar(-3.25, 0, 2.75), PI / 2);
  into('bar.chair', inBar(3.6, 0, 0.35), PI / 2 + 0.5);
  into('bar.chair.seat', inBar(4.05, 0.485, 0.72), PI / 2 + 0.5);
  /* the end of the counter is free: something with a handle would fit there */
  into('bar.case', inBar(1.9, 0.985, -1.5), PI / 2 - 0.2);
  into('bar.case.at', inBar(1.9, 0, -0.75), -PI / 2);
  into('bar.bench', inBar(3.2, 0, 4.4), -PI / 2);
  into('bar.bench.seat', inBar(3.2, 0.47, 3.72), PI / 2);
  /* ---- under the screen */
  m('swings', 6.2, 27.3, 0.15);
  m('swing1', 5.25, 28.2, 0);
  m('swing2', 6.35, 28.2, 0);
  m('slide', -5.2, 29.0, -0.9);
  m('roundabout', 0.4, 30.4, 0);
  m('car', 0.6, 17.4, -PI / 2);
  w.mark('car.seat', -1.2, 17.05, 0, ground(-1.55, 17.2) + 0.55);
  w.mark('car.back', -1.55, 15.95, 0, ground(-1.55, 17.2) + 0.55);
  m('screen', -0.4, 35.6, 0);
  m('corner', -7.4, 30.5, -0.35);
  m('screen.door', 5.7, 38.6, 0);
  m('screen.back', 0, 45.2, PI);
  m('ladder', 8.4, 43.0, PI);
  /* ---- the fence, and what is on the other side of it */
  const px = POSTS[39].p[0],
    pz = POSTS[39].p[2];
  m('fence', -13.4, FENCE_Z - 1.1, 0);
  m('last', px + 0.45, pz - 0.85, 0.05);
  m('gap', -20.5, FENCE_Z + 0.8, 0);
  m('bank', -20.8, 51.6, 0);
  m('water', -21.5, 54.6, 0);
  w.mark('light', -26, 86, PI, WATER);
  /* ---- where a camera likes to stand */
  cam('sign', [9.6, 1.5, -52.4], [3.6, 3.5, -50.2], 52);
  cam('gate', [11.8, 1.7, -50.6], [0, 5.5, 38], 46);
  cam('field', [15, 2.4, -36], [-4, 3.5, 34], 54);
  cam('rows', [-14.5, 1.25, -21.5], [9, 1.0, 9], 40);
  cam('screen', [6.5, 1.5, 9], [-1, 9, 40], 56);
  cam('corner', [-6.6, 1.6, 27], [-9.2, 12.5, 40.4], 34);
  cam('play', [11.5, 1.35, 22.5], [-1.5, 1.4, 34], 48);
  cam('car', [1.9, 1.3, 20.8], [-1.6, 0.8, 16.6], 46);
  cam('last', [-17.8, 1.55, 40.6], [-23.4, 1.2, 60], 50);
  cam('water', [-21.6, 1.5, 47.8], [-26, 2.0, 84], 40);
  cam('back', [-17, 1.6, 53.8], [2, 8.5, 41], 56);
  cam('lake', [-4, 9, 66], [0, 9, 40], 52);
  const I = (n: string, from: THREE.Vector3, look: THREE.Vector3, fov: number) =>
    (cams[n] = { from: from.toArray() as [number, number, number], look: look.toArray() as [number, number, number], fov });
  I('booth', inBooth(2.0, 1.72, 0.42), inBooth(-1.4, 1.02, -0.12), 68);
  I('nest', inBooth(-0.55, 0.72, -0.95), inBooth(-1.95, 0.28, -1.12), 58);
  I('bench', inBooth(-0.35, 1.6, -0.3), inBooth(-2.1, 1.3, -0.75), 56);
  I('port', inBooth(1.1, 1.72, 0.7), inBooth(0.0, 1.5, 6), 50);
  I('atPort', inBooth(0.42, 1.62, 3.4), inBooth(0.38, 1.52, 1.4), 36);
  I('lever', inBooth(0.35, 1.6, -0.35), inBooth(2.1, 1.45, -0.85), 44);
  I('bar', inBar(4.6, 1.75, 2.4), inBar(-2.4, 1.0, -1.6), 62);
  I('counter', inBar(-0.4, 1.55, 0.35), inBar(-1.6, 1.4, -3.2), 58);
  I('summers', inBar(-3.4, 1.55, -0.55), inBar(-5.7, 1.5, -0.55), 58);
  I('barDoor', inBar(4.6, 1.55, 9.6), inBar(-0.9, 1.7, 3), 50);
}
