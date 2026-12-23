// All of Marrow from the lake, late in the evening: ten houses on Shoreline Road, the backs of the shops, the church that has no bell, the old ski hill.
// One light after another goes out in it. The last one belongs to the Makis, and it is the dot of the i.
import * as THREE from 'three';
import type { Env, LightDef, World } from '../../core/world';
import { mat } from '../../gfx/materials';
import { halo, mist } from '../../gfx/fx';
import { Flora } from '../../kit/flora';
import { glowsOf } from '../../kit/glows';
import { church, waterTower } from '../../kit/landmarks';
import * as X from '../../kit/ext';
import { cut, fit, F, paint } from '../../kit/signs';
import { C, lerp, noise2, PI, rng, smooth, TAU, V } from '../../core/util';
import { BACK, HOUSES, height, number, onHill, run, TOWER } from '../town/plan';
import { LAKE_Y } from './lake';
import { Few } from './moth';
import { still } from './water';

export const LATE: Env = {
  sky: {
    top: '#03050d',
    mid: '#0a1430',
    low: '#2b3f68',
    sun: [-0.8, 0.02, -0.55],
    sunCol: '#1c2c50',
    sunSize: 0,
    stars: 1.15,
    cloud: 0.34,
    cloudCol: '#0c1429',
    cloudLit: '#1d2b4a',
    ground: '#04060c',
  },
  fog: { c: '#16223e', sun: '#1c2a48', d: 0.0016, k: 0.05, y: LAKE_Y, max: 0.62 },
  hemi: { s: '#44568c', g: '#12141c', i: 0.62 },
  env: 0.4,
  wind: 0.35,
  rim: '#22304e',
  amb: 'none',
  post: { exposure: 1.05, bloom: 0.7, sat: 1.05, contrast: 1.05, shadow: '#6c7694', high: '#9a8468', vig: 0.42 },
};
/** walls, from the west, as in `town/homes.ts` */
const WALL = ['#a9b8a8', '#c4b48c', '#d8d2c0', '#8fa4ac', '#c89a78', '#b8b8a4', '#9c8478', '#cfc49a', '#a8b4b8', '#c4a48c'];
/** whose porch is lit in the evening. Mrs. Dunn works nights, and Mr. Brandt reads the meters */
const PORCH = [1, 0, 1, 1, 1, 1, 0, 1, 1, 1];
/** when each of them goes to bed: 0 with the shops, 5 last of all. Then there is one lamp left. A week later Mr. Brandt is up longer than anybody */
const BED = [2, 4, 3, 5, 3, 1, 0, 0, 0, 0],
  THEN = [2, 4, 3, 3, 1, 1, 5, 0, 0, 0];
/** how often a light goes out before the last one is alone */
export const STEPS = 6;
/** how high the lamp hangs above the lake, twice: so far below it its reflection is. The letter i is a lamp and its reflection */
export const DEEP2 = 2 * (2.56 - LAKE_Y);

/** the lamp as the eye remembers it: a round thing with an edge, white in the middle */
const disc = () =>
  paint('title-disc', 128, 128, (g, W) => {
    const q = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
    q.addColorStop(0, 'rgba(255,255,255,1)');
    q.addColorStop(0.5, 'rgba(255,244,222,1)');
    q.addColorStop(0.74, 'rgba(255,214,150,.96)');
    q.addColorStop(0.86, 'rgba(255,176,92,.5)');
    q.addColorStop(1, 'rgba(255,150,60,0)');
    g.clearRect(0, 0, W, W);
    g.fillStyle = q;
    g.fillRect(0, 0, W, W);
  });

/** `later`: the Friday after, for the end of the credits. Every porch has its lamp on, Mr. Brandt's as well */
export function marrow(w: World, later = false) {
  const b = w.b,
    r = rng(1986),
    G = glowsOf(w);
  w.phys.height = height;
  const night = later ? THEN : BED,
    lawn = mat('grass'),
    peb = mat('pebbles'),
    con = mat('concrete'),
    col = C('#fff');
  X.terrain(
    w,
    [-168, -108, 180, 64],
    4,
    (_x, z) => (z > 51 ? peb : lawn),
    (x, z) => col.setRGB(1, 1, 1).multiplyScalar(0.8 + 0.3 * noise2(x * 0.2, z * 0.2)),
    -0.02,
  );
  X.strip(w, [[-160, 40], [170, 40]], 7, { m: mat('asphalt', { bump: 0.45 }), y: 0.02 }); // prettier-ignore

  /** the lights by the time they go out */
  const bed: LightDef[][] = Array.from({ length: STEPS }, () => []);
  let last: LightDef | null = null,
    P = V();

  // ---- Shoreline Road
  HOUSES.forEach((x, i) => {
    const maki = i === 2,
      dark = i === 6 && !later,
      h = X.house(w, x, 26 + BACK[i], 0, {
        seed: i + 3,
        col: WALL[i],
        trim: maki ? '#5a6a5c' : '#efe8d6',
        fl: i % 4 === 1 ? 1 : 2,
        porch: i % 3 === 2 && !maki ? 'half' : 'full',
        w: i % 4 === 1 ? 10 : 9,
        axis: maki ? 'x' : undefined,
        num: number(i),
        lit: dark ? 0 : i === 6 ? 1 : i === 1 ? 0.75 : 0.45,
        porchOn: !dark && (later || !!PORCH[i]),
        tag: 'win',
        shut: i % 3 === 0 ? '#3c5048' : undefined,
        chim: maki || i === 0 || undefined,
        pumpkin: !dark,
      });
    /* seen from the lake a lamp is mostly its own glow */
    if (h.light.on) {
      const far = halo('#ff9d4a', 7.5, 0.66);
      far.position.copy(h.bulb).setZ(h.bulb.z + 1.4);
      w.scene.add(far);
      h.light.halo = far;
    }
    for (const q of h.wins) q.noPool = true;
    if (maki) {
      last = h.light;
      last.pri = 4;
      P = h.bulb;
      bed[night[i]].push(...h.wins);
    } else bed[night[i]].push(h.light, ...h.wins);
  });

  // ---- behind it: Main Street from the back, the church, the hill
  const shops = w.light(-7, 9, -17, '#ff9a5a', 0, 1, { noPool: true });
  bed[0].push(shops);
  const brick = mat('brick'),
    side = mat('siding');
  for (const [z, D, x0, x1, lo, hi] of [
    [0.4, 11, -61, 78, 4.8, 7.6],
    [-26, 13, -55, 78, 6.4, 10.4],
  ])
    for (let x = x0; x < x1;) {
      const W = r.r(8, 12.5),
        H = r.r(lo, hi);
      b.use(r() < 0.6 ? brick : side, r.pick(['#b89a88', '#a8a08c', '#8c9494', '#c0b090']));
      b.box(x + W / 2, -0.5, z, W - 0.1, H + 0.5, D);
      b.use(con, '#b8b2a4');
      b.box(x + W / 2, H, z, W + 0.1, 0.3, D + 0.2);
      /* flats over the shops */
      for (let k = 0; k < 3; k++)
        if (r() < 0.36)
          G.panel(shops, b, r.pick(['#ffc478', '#ffb060', '#ffd69a']), 1.1, (q) =>
            q.pic(x + W * (0.22 + 0.28 * k), H - 1.7, z + D / 2 + 0.03, 1, 1.3),
          );
      x += W;
    }
  {
    /* the picture house is the first to go: it is over anyway */
    const blade = cut('title-blade', 60, 300, (g, W, h) => {
      g.fillStyle = '#5a2414';
      g.fillRect(0, 0, W, h);
      g.fillStyle = '#ffb070';
      for (const [i, c] of ['V', 'I', 'S', 'T', 'A'].entries()) fit(g, c, W / 2, 34 + i * 58, W * 0.74, 50, F.ov, 800);
    });
    b.use(mat(null, { rough: 0.6 }), '#5a1c14');
    b.box(-7, 6.4, -18.4, 1.6, 7.6, 0.4);
    G.panel(shops, b, '#ffffff', 3.4, (q) => q.pic(-7, 10.2, -18.1, 1.5, 7.4), { cut: blade });
    G.panel(shops, b, '#fff0c8', 2.6, (q) => q.pic(-7, 6.3, -17.6, 9, 0.9));
    G.halo(shops, V(-7, 9.4, -17), 13, '#ff9450', 0.6);
    G.halo(shops, V(-7, 6.6, -16.6), 20, '#ffb468', 0.55);
  }
  const ch = church(w, -84, -27, PI / 2, { lit: true });
  ch.light.noPool = true;
  bed[0].push(ch.light);
  waterTower(w, TOWER.x, TOWER.z, 0.12, 21, false);
  /* the mast of the station. Nobody is on the air before midnight */
  b.use(mat('metal'), '#8a8480');
  {
    const x = -60,
      z = -60,
      y = height(x, z),
      H = 41;
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU,
        c = ((k + 1) / 3) * TAU;
      b.bar(x + 0.7 * Math.sin(a), y, z + 0.7 * Math.cos(a), x, y + H, z, 0.09, 4);
      for (let i = 0; i < 13; i++) {
        const t = i / 13,
          u = (i + 1) / 13;
        b.bar(x + 0.7 * (1 - t) * Math.sin(a), y + H * t, z + 0.7 * (1 - t) * Math.cos(a), x + 0.7 * (1 - u) * Math.sin(c), y + H * u, z + 0.7 * (1 - u) * Math.cos(c), 0.045, 3); // prettier-ignore
      }
      b.bar(x, y + H * 0.72, z, x + 17 * Math.sin(a + 0.4), y, z + 17 * Math.cos(a + 0.4), 0.03, 3);
    }
  }
  X.hills(w, 236, 24, '#101a34', PI * 0.56, PI * 1.46, -2, 3);

  // ---- trees
  const fl = new Flora(w);
  fl.cell = 60;
  for (const [i, x] of [-101, -66, -57, -21, -2.4, 16.5, 35.6, 54.5, 74, 84, 93, 111.5, 134].entries()) {
    if (i % 3 === 1) fl.birch(x, 19 + r.r(-3, 5), { h: r.r(8, 10), seed: i + 2 });
    else fl.maple(x, 17 + r.r(-3, 4), { h: r.r(7.5, 10.5), seed: i + 4, bare: i % 4 === 0 });
  }
  for (let i = 0, k = 0; i < 54 && k < 900; k++) {
    const x = r.r(-120, 130),
      z = r.r(-104, -40);
    if (onHill(x, z) < 0.3 || r() < run(x, z) * 0.96 || Math.hypot(x - TOWER.x, z - TOWER.z) < 9) continue;
    fl.pine(x, z, { h: r.r(9, 16), seed: i + 60 });
    i++;
  }
  for (let i = 0; i < 13; i++) fl.pine(-118 - r() * 44, r.r(-20, 30), { h: r.r(9, 17), seed: i + 130 });
  for (let i = 0; i < 9; i++) fl.pine(140 + r() * 34, r.r(-20, 30), { h: r.r(9, 17), seed: i + 150 });
  for (let i = 0; i < 24; i++) fl.bush(-130 + r() * 270, 46 + r.r(0, 5), { r: r.r(0.4, 0.9), seed: i });
  fl.done();

  // ---- the pier comes a long way out, and nobody is on it
  b.use(mat('plank'), '#7a7060');
  b.box(12, 0, 61, 2.7, 0.12, 28);
  for (let z = 50; z < 76; z += 4.2) for (const s of [1, -1]) b.cyl(12 + s * 1.2, -5, z, 0.13, 0.12, 5.9, 7);
  b.box(12, 0.95, 74.8, 2.4, 0.07, 0.07);
  X.guardrail(w, [[-140, 46.4], [9, 46.4]]); // prettier-ignore
  X.guardrail(w, [[15, 46.4], [140, 46.4]]); // prettier-ignore

  // ---- the lake
  const wt = still(LAKE_Y, [640, 340], { deep: '#02050a', at: [-20, 52 + 168], calm: 0.75 });
  w.scene.add(wt.mesh);
  w.obj.water = wt;
  w.obj.mirror = wt.mirror;
  const mi = mist(18, [-120, 58, 110, 92], LAKE_Y + 0.05, 16, '#3a4c78', 0.09, 4);
  w.scene.add(mi);
  wt.mirror.not.push(mi);

  // ---- the one that stays on
  const m = new THREE.SpriteMaterial({ map: disc(), transparent: true, depthWrite: false, depthTest: false, fog: false }),
    eye = new THREE.Sprite(m),
    aura = halo('#ffad58', 1, 1),
    few = new Few(7);
  eye.position.copy(P).setZ(P.z + 2.2);
  eye.renderOrder = 82;
  aura.position.copy(eye.position);
  aura.material.depthTest = false;
  aura.renderOrder = 81;
  few.g.position.copy(eye.position).setZ(P.z + 3);
  wt.mirror.not.push(few.g);
  w.scene.add(eye, aura, few.g);
  w.obj.bulb = P;
  /** a little light for whoever flies past us */
  w.obj.near = w.light(0, 0, 0, '#ffca90', 3.4, 4, { pri: 9 });
  /* who is still up. A light that never was on cannot go out */
  const up = bed.map((l) => l.filter((q) => q.on));
  /** where each of them is, for the ear */
  w.obj.from = up.map((l) => l[0]?.p || P);
  /** `n` times a light has gone out */
  w.obj.quiet = (n: number) => up.forEach((l, i) => l.forEach((q) => (q.on = i >= n)));
  /** the last lamp. `k`: 0 one among many, 1 the only one, and as large as the letters want it (`d` metres across). `p`: how much of it is left, `c`: how many moths */
  w.obj.last = (t: number, d: number, k: number, p = 1, c = k) => {
    const l = last!,
      s = d * lerp(0.3, 1, k);
    l.on = p > 0;
    l.i = lerp(17, 30, k) * p;
    l.r = lerp(10, 15, k);
    if (l.halo) l.halo.userData.o = 0.66 * p;
    eye.visible = aura.visible = k > 0.01 && p > 0.004;
    eye.scale.setScalar(s * 1.36);
    m.color.set('#ffffff').multiplyScalar(lerp(1.2, 2.6, k) * p);
    m.opacity = Math.min(1, k * 1.6) * Math.min(1, p * 3);
    aura.scale.setScalar(s * 6.4);
    aura.material.opacity = 0.5 * k * p;
    few.at(t, d, c, lerp(0.1, 1, p));
  };
  w.obj.last(0, 2.6, 0);
  w.obj.look = [-30, 1, 120, -30, 2, 26];
}
