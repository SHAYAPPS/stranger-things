// Marrow Lanes: six lanes, one Dot. The town pushed off the hill in 1951 needed somewhere to go on a Saturday, and it has gone here ever since.
// Street at +z, pins at -z. The people sit with their backs to the door and look at a wall that is big enough for thirty-six names.
import * as THREE from 'three';
import { World, type Env } from '../core/world';
import { E } from '../core/engine';
import { Builder } from '../gfx/builder';
import { glow, mat } from '../gfx/materials';
import { motes } from '../gfx/fx';
import { clamp, damp, lerp, PI, V } from '../core/util';
import { letLightIn } from './whitlock/door';
import { lampPost } from './whitlock/outside';
import { prints } from './lanes/prints';
import { FOUL, LX, PIT, PX } from './lanes/oil';
import { Mirror } from './lanes/reflect';
import { hall, HW, Pins, TOP } from './lanes/hall';
import { AISLE, back, BAR, DESK, DOOR, FOUR, ROWA, ROWB, STOOLS, Y1, Y2, ZB, ZW } from './lanes/back';
import { PROJ, Wall } from './lanes/wall';
export { TEAMS } from './lanes/prints';
/** `league`: Saturday evening, everybody is here. `open`: any other evening. Two lanes lit, nobody waiting */
export type LanesV = 'league' | 'open';
const env = (v: LanesV): Env => ({
  interior: true,
  sky: {
    top: '#0e1830',
    mid: '#24304e',
    low: v === 'league' ? '#7a5a5e' : '#3a3a56',
    cloud: 0.5,
    cloudCol: '#1a2238',
    cloudLit: '#6a5060',
    sun: [-0.4, -0.1, -0.9],
    sunCol: '#000000',
    sunSize: 0,
    stars: 0.5,
  } as any,
  fog: { c: '#2a2430', d: 0.004, max: 0.6 },
  hemi: { s: '#c8a88a', g: '#6a4a34', i: 0.62 },
  env: 0.42,
  rim: '#5a4638',
  amb: 'house',
  post: { exposure: 1.06, bloom: 0.5, sat: 1.05, shadow: '#7c7684', high: '#988a6c', vig: 0.42 },
});
/** where the lamps with the orange shades hang: over the seats, over the counter, over the rest. And how bright */
const PENDANTS: [x: number, y: number, z: number, i: number, r: number][] = [
  [PX[0], 2.62, 4.4, 8, 5.6],
  [PX[1], 2.62, 4.4, 8, 5.6],
  [PX[2], 2.62, 4.4, 8, 5.6],
  [-4.3, 2.62, 8.75, 9, 5.4],
  [-0.9, 2.62, 8.3, 8, 5.6],
  [1.8, 2.62, 9.2, 7, 5.2],
  [4.9, 2.5, 8.2, 9, 5.2],
];
export function lanes(v: LanesV = 'league'): World {
  const w = new World(0),
    S = prints();
  w.name = 'lanes';
  w.env = env(v);
  w.phys.height = () => -0.3;
  w.phys.bounds = [-HW + 0.3, FOUL - 0.55, HW - 0.3, ZW - 0.3];
  w.surf = (_, z) => (z < 2.75 ? 'wood' : z < ZB ? 'carpet' : 'tile');
  // ---- the lanes, twice
  const M = new Mirror({
      p: V(0, 0, 0),
      n: V(0, 1, 0),
      k: 0.5,
      mips: true,
      hide: () => [H.floor, behind, ...extra, ...w.actors.map((a: any) => a.root).filter((r) => r.position.z > 2.4)],
    }),
    H = hall(w, S, M),
    behind = back(w, S),
    extra: THREE.Object3D[] = [],
    pins = new Pins(w),
    wall = new Wall(w);
  w.disposables.push(M);
  w.obj.hall = H;
  w.obj.mirror = M;
  w.obj.pins = pins;
  w.obj.wall = wall;
  // ---- light
  const shade = mat(null, { rough: 0.45, side: THREE.DoubleSide, emissive: '#ff8a34', ei: 0.9, key: 'lanes shade' }) as THREE.MeshStandardMaterial,
    bulbs = glow('#ffd49a', 3.2),
    base = bulbs.color.clone(),
    q = new Builder();
  q.cast = false;
  for (const [x, y, z] of PENDANTS) {
    q.use(mat(null, { rough: 0.45, key: 'iblack' }), '#2a1a12');
    q.bar(x, y + 0.2, z, x, TOP, z, 0.005, 5);
    q.cyl(x, y + 0.17, z, 0.045, 0.03, 0.06, 14);
    q.use(shade, '#c8501e');
    q.lathe(
      x,
      y,
      z,
      [
        [0.215, -0.02],
        [0.222, 0.0],
        [0.2, 0.07],
        [0.13, 0.145],
        [0.045, 0.18],
      ],
      24,
    );
    q.use(bulbs);
    q.sphere(x, y + 0.055, z, 0.045, 0.045, 0.045, 12, 8);
  }
  const lampG = q.build(w.scene);
  extra.push(lampG);
  const house = PENDANTS.map(([x, y, z, i, r], n) => w.light(x, y - 0.12, z, '#ffb878', i, r, { tag: 'house', pri: n < 3 ? 1.15 : 1 }));
  house.push(w.light(0, 2.95, 0.7, '#ffcf98', 9, 7.5, { tag: 'house', pri: 1.1 }));
  const hi = house.map((l) => l.i);
  /* what comes back from the wall, on to everybody who is looking at it */
  const front = [-3.3, 0, 3.3].map((x) => w.light(x, 2.1, -1.7, '#ffe4b6', 0, 10.5, { tag: 'wall', pri: 1.5 })),
    plate = w.light(PROJ.x - 0.05, PROJ.y + 0.32, PROJ.z - 0.02, '#ffdca4', 0, 2.6, { tag: 'wall', pri: 1.3 });
  let level = 1,
    want = 1,
    pace = 1.6,
    lane = v === 'league' ? 1 : 0.45;
  w.ups.push((dt) => {
    level = damp(level, want, pace, dt);
    const g = wall.glow;
    house.forEach((l, i) => (l.i = hi[i] * level));
    shade.emissiveIntensity = 0.05 + 0.85 * level;
    bulbs.color.copy(base).multiplyScalar(0.03 + 0.97 * level);
    for (const l of front) l.i = 15 * g * (1 - 0.45 * level);
    plate.i = 2.2 * wall.on;
    H.lanes(lerp(0.06, 1, level) * lane);
    H.pinsLit(lerp(0.16, 1, level));
    H.u.uWall.value = g;
    if (E.world === w) E.pool.hemi.intensity = w.env.hemi.i * lerp(0.3 + 0.3 * g, 1, level);
  });
  /** the lamps with the orange shades and the ones over the lanes, together. 1 is an evening like any other, 0 is off; .12 is for a speech */
  w.obj.house = (k: number, secs = 1.5) => {
    want = clamp(k);
    pace = 3 / Math.max(0.05, secs);
    if (!secs) level = want;
  };
  w.obj.houseAt = () => want;
  // ---- outside
  outside(w, extra);
  // ---- marks: x, z, which way, and how high the floor is there
  const m = (n: string, x: number, z: number, a: number, y = 0) => w.mark(n, x, z, a, y);
  /* four seats on every bench, front row first, from her right to her left */
  let n = 1;
  for (const [z, y] of [
    [ROWA, 0],
    [ROWB, Y1],
  ])
    for (const x of PX)
      for (const o of FOUR) {
        m('seat' + n, x + o, z, PI, y);
        m('stand' + n, x + o, z - 0.44, PI, y);
        n++;
      }
  m('ada', PROJ.x - 0.72, 2.72, 0.12);
  m('adawrites', PROJ.x - 0.5, PROJ.z + 0.46, PI - 0.5);
  m('vale', 3.35, ZB + 0.52, PI, Y2);
  m('plug', -0.62, ZW - 0.55, 0, Y2);
  m('juke', -1.35, ZW - 1.05, 0, Y2);
  m('dot', -4.2, DESK.z + 0.82, PI, Y2);
  m('shoes', -4.2, DESK.z - 0.62, 0, Y2);
  m('snack', BAR.x + 0.62, 8.1, -PI / 2, Y2);
  STOOLS.forEach((z, i) => m('stool' + (i + 1), BAR.x - 0.66, z, PI / 2, Y2));
  m('door', DOOR.x, ZW - 0.9, PI, Y2);
  m('doorout', DOOR.x, ZW - 0.55, 0, Y2);
  m('railL', -3.6, ZB + 0.5, PI, Y2);
  m('railM', 0, ZB + 0.5, PI, Y2);
  m('railR', 4.6, ZB + 0.5, PI, Y2);
  m('aisleL', -AISLE, 5.4, PI, Y1);
  m('aisleR', AISLE, 5.4, PI, Y1);
  LX.forEach((x, i) => {
    m('lane' + (i + 1), x, 1.9, PI);
    m('line' + (i + 1), x, FOUL + 0.32, PI);
  });
  m('rack', 0.42, 1.5, -PI / 2);
  m('projector', PROJ.x + 0.1, PROJ.z + 0.5, PI);
  m('high', -HW + 0.75, 3.5, -PI / 2);
  m('teams', -HW + 0.75, 4.42, -PI / 2);
  m('lockers', -HW + 1.1, 6.98, -PI / 2, Y2);
  m('standings', 0.06, ZW - 1.1, 0, Y2);
  m('gum', 0.45, ZW - 1.25, 0, Y2);
  m('thermos', BAR.x - 0.62, 7.2, PI / 2, Y2);
  m('coats', 4.2, ZW - 0.85, 0, Y2);
  m('gate', HW - 0.45, -0.35, PI);
  m('kyle', 0, PIT - 0.55, 0, 0);
  m('kyleout', HW - 0.4, -1.6, 0, 0.03);
  w.zone('lanes', [-HW, -16, HW, ZW], { y0: -1, y1: 5, interior: true });
  w.obj.cam = CAM;
  w.build();
  letLightIn(w);
  const dust = motes(140, [10, 2.2, 12], { c: '#ffe0b0', size: 0.012, vel: [0.01, 0.006, 0], swirl: 0.03, add: true, op: 0.4 } as any);
  dust.position.set(0, 1.9, -3);
  w.scene.add(dust);
  extra.push(dust);
  return w;
}
/** a street at the end of a Saturday: wet road, one honest lamp, a wall with two windows in it */
function outside(w: World, hide: THREE.Object3D[]) {
  const keep = w.b,
    b = (w.b = new Builder()),
    GY = Y2 - 0.12;
  b.cast = false;
  b.use(mat('concrete'), '#7a7470');
  b.quad([-9, GY, ZW + 2.4], [12, GY, ZW + 2.4], [12, GY, ZW + 0.08], [-9, GY, ZW + 0.08]);
  b.box(1.5, GY - 0.12, ZW + 2.45, 21, 0.125, 0.14);
  b.use(mat('asphalt', { rough: 0.5, env: 1.4, key: 'lanes road' }), '#4a4a52');
  b.quad([-9, GY - 0.12, ZW + 10], [12, GY - 0.12, ZW + 10], [12, GY - 0.12, ZW + 2.5], [-9, GY - 0.12, ZW + 2.5]);
  b.use(mat('brick'), '#6a4a42');
  b.box(1.5, GY, ZW + 13, 21, 6, 4);
  const lit = glow('#ffb868', 0.9);
  b.use(mat(null, { rough: 0.55, key: 'ipaint' }), '#8a8070');
  for (const x of [-3, 0.6, 4.4, 7.6]) b.box(x, 1.2, ZW + 10.96, 1.3, 1.7, 0.08);
  b.use(mat(null, { rough: 0.1, env: 2 }), '#0e141a');
  for (const x of [-3, 7.6]) b.box(x, 1.3, ZW + 10.94, 1.1, 1.5, 0.08);
  b.use(lit);
  for (const x of [0.6, 4.4]) b.box(x, 1.3, ZW + 10.94, 1.1, 1.5, 0.08);
  const g = b.build(w.scene);
  w.b = keep;
  hide.push(g);
  const h = w.phys.height;
  w.phys.height = () => GY;
  const lamp = lampPost(w, -0.6, ZW + 2.2, PI, { y: GY, i: 46, tag: 'street', moths: true }),
    extra = lampPost(w, 4.6, ZW + 8.8, 0, { y: GY, i: 40, tag: 'extra', moths: false, col: '#ffc88c' });
  w.phys.height = h;
  extra.show(false);
  w.obj.street = lamp;
  /** one that nobody put there. Hidden until a scene wants it; it can be seen through the door */
  w.obj.extra = extra;
}
/** camera places that work: from, look, fov */
export const CAM = {
  /** what you see when you come in: the whole place, and the light at the end of it */
  in: { from: [1.9, 1.95, 10.0], look: [0.1, 1.05, -4], fov: 62 },
  /** over the heads of everybody, at the wall */
  wall: { from: [0.0, 2.25, 6.9], look: [0, 1.75, -12.8], fov: 44 },
  /** low on lane three: the names, and the names again in the oil */
  oil: { from: [-0.93, 0.34, -0.4], look: [-0.2, 1.05, -12.8], fov: 40 },
  /** Ada beside the projector, seen from the first row */
  ada: { from: [0.55, 1.28, 4.15], look: [-0.62, 1.42, 2.6], fov: 40 },
  /** Ada from below the light, with the wall behind her */
  adawall: { from: [-1.35, 1.12, 4.0], look: [-0.35, 1.62, -6], fov: 50 },
  /** everybody, from where the pins are looking: faces in the light of the names */
  people: { from: [0.4, 1.7, -0.7], look: [0, 1.0, 5.2], fov: 62 },
  left: { from: [-1.7, 1.35, 1.2], look: [-3.8, 1.05, 5.0], fov: 46 },
  right: { from: [1.7, 1.35, 1.2], look: [3.8, 1.05, 5.0], fov: 46 },
  /** him, behind the rail */
  vale: { from: [2.55, 1.62, 4.6], look: [3.4, 1.72, 6.7], fov: 34 },
  /** the plug */
  plug: { from: [-1.5, 1.05, 9.2], look: [-0.62, 0.78, 10.6], fov: 38 },
  /** her hand and the glass */
  hand: { from: [0.42, 1.62, 3.5], look: [-0.02, 0.98, 2.96], fov: 36 },
  /** from the counter: six lanes, which is what Dot sees */
  dot: { from: [-4.3, 1.9, 9.4], look: [0.6, 0.7, -4], fov: 58 },
  /** Dot, and all the shoes behind her */
  desk: { from: [-3.3, 1.75, 6.95], look: [-4.4, 1.55, 9.2], fov: 48 },
  /** the shelf with the thermos */
  thermos: { from: [4.75, 2.0, 7.5], look: [5.7, 1.98, 7.22], fov: 36 },
} as Record<string, { from: number[]; look: number[]; fov: number }>;
