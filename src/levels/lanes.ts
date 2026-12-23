// Marrow Lanes: six lanes, one Dot. The town pushed off the hill in 1951 needed somewhere to go on a Saturday, and it has gone here ever since.
// Street at +z, pins at -z. The people sit with their backs to the door and look at a wall that is big enough for thirty-six names.
import * as THREE from 'three';
import { World, type Env } from '../core/world';
import { A } from '../core/audio';
import { E } from '../core/engine';
import { Builder } from '../gfx/builder';
import { glow, mat } from '../gfx/materials';
import { motes } from '../gfx/fx';
import { clamp, damp, lerp, PI, rng, smooth, V } from '../core/util';
import { parkedCar } from '../kit/cars';
import { letLightIn } from './whitlock/door';
import * as X from '../kit/ext';
import { glowsOf } from '../kit/glows';
import { Alley } from './lanes/bowl';
import { Kyle } from './lanes/kyle';
import { prints } from './lanes/prints';
import { FOUL, LX, PIT, PX } from './lanes/oil';
import { Mirror } from './lanes/reflect';
import { hall, HW, paint, Pins, TOP } from './lanes/hall';
import { AISLE, back, BAR, DESK, DOOR, FOUR, ROWA, ROWB, STOOLS, Y1, Y2, ZB, ZW } from './lanes/back';
import { PROJ, Wall } from './lanes/wall';
export { TEAMS } from './lanes/prints';
/** `league`: Saturday evening, everybody is here. `open`: a weekday after school. Two lanes lit, two being oiled, and it is quiet enough to hear the seventh */
export type LanesV = 'league' | 'open';
const env = (v: LanesV): Env =>
  v === 'league'
    ? {
        interior: true,
        sky: {
          top: '#0e1830',
          mid: '#24304e',
          low: '#7a5a5e',
          cloud: 0.5,
          cloudCol: '#1a2238',
          cloudLit: '#6a5060',
          sun: [-0.4, -0.1, -0.9],
          sunCol: '#000000',
          sunSize: 0,
          stars: 0.5,
        } as any,
        fog: { c: '#2a2430', d: 0.004, max: 0.6 },
        hemi: { s: '#e0c4a4', g: '#8a6a50', i: 0.98 },
        env: 0.46,
        rim: '#5a4638',
        amb: 'lanes',
        post: { exposure: 1.08, bloom: 0.48, sat: 1.02, shadow: '#7c7a84', high: '#94896e', vig: 0.38 },
      }
    : {
        interior: true,
        sky: {
          top: '#6c90b4',
          mid: '#b4c4cc',
          low: '#ead8b2',
          cloud: 0.6,
          cloudCol: '#b0b8bc',
          cloudLit: '#f6ead2',
          sun: [-0.4, 0.4, 0.8],
          sunCol: '#000000',
          sunSize: 0,
        } as any,
        fog: { c: '#c4c0b0', d: 0.003, max: 0.6 },
        hemi: { s: '#ccc4b0', g: '#8c7052', i: 0.9 },
        env: 0.42,
        rim: '#4a4640',
        /* nobody is playing: a hall that hums, and once in a while a shoe */
        amb: 'gym',
        post: { exposure: 1.06, bloom: 0.42, sat: 1.0, shadow: '#7c8086', high: '#928a72', vig: 0.38 },
      };
/** where the lamps with the orange shades hang: over the seats, over the counter, over the rest. And how bright */
const PENDANTS: [x: number, y: number, z: number, i: number, r: number][] = [
  [PX[0], 2.62, 4.4, 11, 6.4],
  [PX[1], 2.62, 4.4, 11, 6.4],
  [PX[2], 2.62, 4.4, 11, 6.4],
  [-4.3, 2.62, 8.6, 9.5, 6],
  [-0.9, 2.62, 8.2, 11, 6.4],
  /* not too near the walls: there are things on them that want reading */
  [1.8, 2.62, 8.6, 9.5, 6],
  [4.45, 2.5, 9.25, 10, 6.4],
];
/** a wall full of names, seen from the first row, is worth about one good reading lamp */
const WALLGLOW = 190;
export function lanes(v: LanesV = 'league'): World {
  const w = new World(0),
    S = prints(),
    day = v === 'open';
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
    H = hall(w, S, M, day ? [0.05, 1, 0.05] : [1, 1, 1]),
    behind = back(w, S, day),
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
    /* on a weekday nobody sits there, and Dot pays the bill herself */
    dark = (n: number) => day && n < 3,
    dead = mat(null, { rough: 0.45, side: THREE.DoubleSide, key: 'lanes shade off' }),
    q = new Builder();
  q.cast = false;
  PENDANTS.forEach(([x, y, z], n) => {
    q.use(mat(null, { rough: 0.45, key: 'iblack' }), '#2a1a12');
    q.bar(x, y + 0.2, z, x, TOP, z, 0.005, 5);
    q.cyl(x, y + 0.17, z, 0.045, 0.03, 0.06, 14);
    q.use(dark(n) ? dead : shade, '#c8501e');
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
    if (dark(n)) q.use(mat(null, { rough: 0.45, key: 'iblack' }), '#e8e0d0');
    else q.use(bulbs);
    q.sphere(x, y + 0.055, z, 0.045, 0.045, 0.045, 12, 8);
  });
  const lampG = q.build(w.scene);
  extra.push(lampG);
  const house = PENDANTS.map(([x, y, z, i, r], n) =>
    w.light(x, y - 0.12, z, '#ffc48c', dark(n) ? 0 : i, r, { tag: 'house', pri: dark(n) ? 0.2 : n < 3 ? 1.15 : 1 }),
  );
  house.push(w.light(0, 2.95, 0.7, '#ffd6a4', day ? 7 : 10, 8, { tag: 'house', pri: 1.1 }));
  /* daylight comes in at the door and lies on the floor. It does not go up the wall */
  if (day) w.light(DOOR.x, Y2 + 0.95, ZW - 1.6, '#dbe6ee', 9, 7.5, { tag: 'day', pri: 1.3 });
  const hi = house.map((l) => l.i);
  /*
   * What comes back from the wall, on to everybody who is looking at it. The more names there are, the better you can see the people who read
   * them, and the taller they stand on the wall behind. It costs nothing on an ordinary evening: then the lamps are on, and it is not
   */
  if (!day) w.key = { p: V(0, 2.0, -11.4), t: V(0, 1.35, 5.2), c: '#ffe8c4', i: 0, ang: 0.74, r: 44 };
  const plate = w.light(PROJ.x - 0.05, PROJ.y + 0.32, PROJ.z - 0.02, '#ffdca4', 0, 2.6, { tag: 'wall', pri: 1.3 });
  let level = 1,
    want = 1,
    pace = 1.6,
    odd = false;
  w.ups.push((dt) => {
    level = damp(level, want, pace, dt);
    const g = wall.glow;
    house.forEach((l, i) => (l.i = hi[i] * level));
    shade.emissiveIntensity = 0.05 + 0.85 * level;
    bulbs.color.copy(base).multiplyScalar(0.03 + 0.97 * level);
    plate.i = 2.2 * wall.on;
    H.lanes(lerp(0.06, 1, level));
    H.pinsLit(lerp(0.16, 1, level));
    H.u.uWall.value = g;
    if (E.world === w) {
      E.pool.hemi.intensity = w.env.hemi.i * lerp(0.3 + 0.3 * g, 1, level);
      if (w.key) {
        const k = smooth(0.75, 0.25, level),
          i = WALLGLOW * g * k;
        H.u.uKey.value = k;
        E.pool.key.intensity = i;
        /* shadows of thirty people at every second picture: nobody stands up faster than that */
        E.pool.key.shadow.autoUpdate = false;
        if (i > 0.5 && (odd = !odd)) E.pool.key.shadow.needsUpdate = true;
      }
    }
  });
  /** the lamps with the orange shades and the ones over the lanes, together. 1 is an evening like any other, 0 is off; .12 is for a speech */
  w.obj.house = (k: number, secs = 1.5) => {
    want = clamp(k);
    pace = 3 / Math.max(0.05, secs);
    if (!secs) level = want;
  };
  w.obj.houseAt = () => want;
  /** no talking, no pins, nobody laughs: for as long as somebody has something to say. What is left is a full house holding still */
  w.obj.hush = (on = true) => {
    w.env.amb = on ? 'cinema' : 'lanes';
    if (E.world === w) A.amb(w.env.amb);
  };
  // ---- outside
  outside(w, extra, day);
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
  /* beside the jukebox with the wall on your left: that is how you kneel to get at the socket */
  m('plug', -0.17, ZW - 0.42, -PI / 2, Y2);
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
  /* all of him: behind his gate, on the narrow boards along the wall */
  m('kyle', HW - 0.3, -1.5, -0.2, 0.026);
  m('pit', 0, PIT - 0.55, 0, 0);
  w.zone('lanes', [-HW, -16, HW, ZW], { y0: -1, y1: 5, interior: true });
  /* people from town are sent here by the full name of the place */
  for (const k of Object.keys(w.marks)) w.marks['lanes.' + k] = w.marks[k];
  w.obj.cam = CAM;
  w.build();
  letLightIn(w);
  // ---- the boy behind the pins, and a game on any lane that wants one
  const kyle = new Kyle(w),
    alleys: Alley[] = [];
  w.obj.kyle = kyle;
  /** lane 1 to 6, ready to be played on */
  w.obj.alley = (n: number) => (alleys[n - 1] ??= new Alley(w, pins, kyle, n - 1));
  if (day) {
    for (let l = 0; l < 6; l++) pins.rack(l);
    wall.on = 0;
  }
  const dust = motes(140, [10, 2.2, 12], { c: '#ffe0b0', size: 0.012, vel: [0.01, 0.006, 0], swirl: 0.03, add: true, op: 0.4 } as any);
  dust.position.set(0, 1.9, -3);
  w.scene.add(dust);
  extra.push(dust);
  return w;
}
/** the street: at the end of a Saturday it is wet and has one honest lamp; in the afternoon there is a truck, and somebody's leaves */
function outside(w: World, hide: THREE.Object3D[], day: boolean) {
  const keep = w.b,
    b = (w.b = new Builder()),
    GY = Y2 - 0.12;
  b.cast = false;
  b.use(mat('concrete'), day ? '#d4cab4' : '#7a7470');
  b.quad([-9, GY, ZW + 2.4], [12, GY, ZW + 2.4], [12, GY, ZW + 0.08], [-9, GY, ZW + 0.08]);
  b.box(1.5, GY - 0.12, ZW + 2.45, 21, 0.125, 0.14);
  b.use(mat('asphalt', { rough: day ? 1 : 0.5, env: day ? 0.8 : 1.4, key: 'lanes road ' + day }), day ? '#a8a294' : '#4a4a52');
  b.quad([-9, GY - 0.12, ZW + 10], [12, GY - 0.12, ZW + 10], [12, GY - 0.12, ZW + 2.5], [-9, GY - 0.12, ZW + 2.5]);
  b.use(mat('brick'), day ? '#d08a70' : '#6a4a42');
  b.box(1.5, GY, ZW + 13, 21, day ? 4.4 : 6, 4);
  b.use(paint(), day ? '#efe4c8' : '#8a8070');
  for (const x of [-3, 0.6, 4.4, 7.6]) b.box(x, 1.2, ZW + 10.96, 1.3, 1.7, 0.08);
  b.use(mat(null, { rough: 0.1, env: 2 }), day ? '#2a363c' : '#0e141a');
  for (const x of day ? [-3, 0.6, 4.4, 7.6] : [-3, 7.6]) b.box(x, 1.3, ZW + 10.94, 1.1, 1.5, 0.08);
  if (!day) {
    b.use(glow('#ffb868', 0.9));
    for (const x of [0.6, 4.4]) b.box(x, 1.3, ZW + 10.94, 1.1, 1.5, 0.08);
  } else {
    parkedCar(b, 'pickup', '#7a9a8a', 2.7, GY - 0.11, ZW + 4.0, PI / 2);
    const r = rng(31);
    for (let i = 0; i < 46; i++) {
      b.use(paint(), r.pick(['#d8902c', '#c8641e', '#e8b84a', '#a84a1c']));
      b.push()
        .t(r.r(-3, 6), GY + 0.006, ZW + 0.3 + r() * r() * 2.2)
        .ry(r() * 6)
        .rx(r.r(-0.3, 0.3));
      b.box(0, 0, 0, 0.09, 0.003, 0.07);
      b.pop();
    }
  }
  /* its light falls on the sidewalk, not on the ground under it */
  const h = w.phys.height;
  w.phys.height = () => GY;
  X.streetLamp(w, -0.6, ZW + 2.2, PI, { y: GY, i: 46, on: !day });
  w.phys.height = h;
  /* neither the street nor its lamp belongs in the oil on the lanes */
  hide.push(b.build(w.scene), glowsOf(w).g);
  w.b = keep;
}
/** camera places that work: from, look, fov. `dof` and `range` keep the wide ones sharp from end to end */
export const CAM = {
  /** what you see when you come in: the whole place, and the light at the end of it */
  in: { from: [1.9, 1.95, 10.0], look: [0.1, 1.05, -4], fov: 62, dof: 0.12 },
  /** over the heads of everybody, at the wall */
  wall: { from: [0.0, 2.25, 6.9], look: [0, 1.75, -12.8], fov: 44, range: 9 },
  /** low on lane three: the names, and the names again in the oil */
  oil: { from: [-0.93, 0.34, -0.4], look: [-0.2, 1.05, -12.8], fov: 40, range: 9 },
  /** Ada beside the projector, seen from the first row */
  ada: { from: [0.55, 1.28, 4.15], look: [-0.62, 1.42, 2.6], fov: 40 },
  /** Ada from below the light, with the wall behind her */
  adawall: { from: [-1.35, 1.12, 4.0], look: [-0.35, 1.62, -6], fov: 50, dof: 0.2 },
  /** everybody, from where the pins are looking: faces in the light of the names */
  people: { from: [0.4, 1.7, -0.7], look: [0, 1.0, 5.2], fov: 62, range: 6 },
  left: { from: [-1.7, 1.35, 1.2], look: [-3.8, 1.05, 5.0], fov: 46 },
  right: { from: [1.7, 1.35, 1.2], look: [3.8, 1.05, 5.0], fov: 46 },
  /** him, behind the rail */
  vale: { from: [2.55, 1.62, 4.6], look: [3.4, 1.72, 6.7], fov: 34 },
  /** the plug: somebody on one knee at the mark `plug`, her hand, the note that says not to, and the jukebox still glowing */
  plug: { from: [-0.74, 1.36, 8.55], look: [-0.44, 1.12, 10.4], fov: 37 },
  /** the glass, and the sheet she writes on */
  hand: { from: [0.2, 1.44, 3.3], look: [-0.01, 0.985, 2.97], fov: 38, range: 0.6 },
  /** from the counter: six lanes, which is what Dot sees */
  dot: { from: [-4.3, 1.9, 9.4], look: [0.6, 0.7, -4], fov: 58, dof: 0.25, range: 9 },
  /** Dot, and all the shoes behind her */
  desk: { from: [-3.3, 1.75, 6.95], look: [-4.4, 1.55, 9.2], fov: 48 },
  /** what Kyle sees: ten pins from behind, and a very long way for a ball to come */
  pit: { from: [0.9, 0.62, -14.7], look: [0.9, 0.5, -8], fov: 62, dof: 0.25, range: 9 },
  /** the shelf with the thermos */
  thermos: { from: [4.75, 2.0, 7.5], look: [5.7, 1.98, 7.22], fov: 36 },
} as Record<string, { from: number[]; look: number[]; fov: number; dof?: number; range?: number }>;
