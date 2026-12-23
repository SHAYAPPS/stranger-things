// The town as numbers: what stands where, how high the ground is, which hour and which day it is. Everything else in this folder is built from this.
//
// x runs along Main Street (west is negative), z runs from the hill (negative) to the lake (positive), 0 is the alley side of Main Street.
//   z -92 the overlook on the old ski hill    z -12 Main Street          z 26 ten houses       z 45..50 promenade
//   z -34 the backs of the hill side          z 7 the alley, the yards   z 40 Shoreline Road   z 50..76 harbor and pier
//   x -66 Third Street (station, church, garage, police)                 x 84 School Street (the school)
import type { World } from '../../core/world';
import type { Builder } from '../../gfx/builder';
import type { Flora } from '../../kit/flora';
import type { Glows } from '../../kit/glows';
import type { Cloths } from '../../kit/street';
import type { When } from '../shops/shell';
import type { Day } from '../../kit/current';
import type { Lights } from './lights';
import { fbm, smooth } from '../../core/util';
export type TownV = When;
export type { Day };
/** what day it is when nobody says */
const DAY: Record<TownV, Day> = { day: 'mon', dusk: 'mon', night: 'tue', fest: 'fri', late: 'sat', final: 'sun' };
/** the hands of every clock in town */
const HOUR: Record<TownV, number> = { day: 15.5, dusk: 17.6, night: 21.4, fest: 18.75, late: 23.7, final: 1.08 };
/** 'day', 'day-wed', 'dusk-wed'... */
export const parse = (v: string, day?: string): [TownV, Day] => {
  const [a, d] = String(v).split('-'),
    w = (a in DAY ? a : 'day') as TownV;
  return [w, (day || d || DAY[w]) as Day];
};
export const clock = (v: TownV, d: Day) => (v === 'day' && d === 'sat' ? 12.1 : HOUR[v]);
/** what every part of the town gets to build with */
export interface Town {
  w: World;
  b: Builder;
  G: Glows;
  fl: Flora;
  /** flags, banners, washing */
  cl: Cloths;
  /** every lamp by name */
  L: Lights;
  v: TownV;
  day: Day;
  /** daylight */
  sun: boolean;
  /** street lamps and signs are lit */
  on: boolean;
  /** things that can shine are built: from dusk on, and in the last night, when they start dark */
  lit: boolean;
  fest: boolean;
  fin: boolean;
  /** ground with something on it: no tree, no grass. [x0, z0, x1, z1] */
  keep: number[][];
}

// ---------------------------------------------------------------- the houses
export const HOUSES = [-84, -48, -30, -12, 7, 26, 45, 64, 102, 121];
/** how far a house stands back from its place in the row. The first four hold still: three-gardens happens behind them */
export const BACK = [0, 0, 0, 0, -1.4, 0, -2.2, -0.8, 0, -1.6];
export const FAMILY = ['aho', 'dunn', 'maki', 'whitlock', 'peltier', 'koski', 'brandt', 'laine', 'ruiz', 'hale'];
export const number = (i: number) => String(114 + (i - 2) * 6);

// ---------------------------------------------------------------- Main Street
/** The ten real street lamps, evenly spaced along the lake-side curb. Whoever stands anywhere on Main Street can count them, and one day there are ten and one */
export const LAMPS = Array.from({ length: 10 }, (_, i) => -62 + i * 14.2);
export const KERB = { 1: -17.02, [-1]: -6.98 } as Record<1 | -1, number>;

// ---------------------------------------------------------------- the ground
/** the overlook, the water tower, the county's yard with the plow: level ground on the hill. x, z, radius, height */
/* as high as this so that the lamps on Main Street can be seen over the roofs in front of them */
export const VIEW = { x: 0, z: -88, y: 27 },
  TOWER = { x: 44, z: -68 },
  PLOW = { x: 57, z: -62 };
const PADS = [
  [VIEW.x, VIEW.z, 5, VIEW.y],
  [TOWER.x, TOWER.z, 6, 17.2],
  [PLOW.x, PLOW.z, 6, 12],
];
/** the way up: from the gap beside the Marrow Current to the overlook */
export const PATH: number[][] = [
  [25.3, -20.6],
  [25.3, -34],
  [17, -42],
  [27, -50],
  [15, -58.5],
  [25, -67],
  [10, -75],
  [12, -82],
  [2, -86],
];
/** the track the plow comes down */
export const TRACK: number[][] = [
  [84, -66],
  [70, -63],
  [57, -62],
  [48, -66],
];
/** The old ski hill behind Main Street. Third Street and School Street go round it; the shops stand on the flat in front */
const shape = (x: number, z: number) => {
  let h = smooth(-34, -62, z) * 2.2;
  h += 24.6 * smooth(-36, -90, z) * smooth(-54, -12, x) * (1 - 0.89 * smooth(50, 82, x));
  h += (fbm(x * 0.05, z * 0.05, 3) - 0.5) * 3 * smooth(-60, -80, z) * (1 - 0.6 * run(x, z));
  for (const [px, pz, r, y] of PADS) {
    const d = Math.hypot(x - px, z - pz);
    if (d < r + 7) h += (y - h) * (1 - smooth(r, r + 7, d));
  }
  h -= smooth(50, 60, z) * 1.9;
  h -= Math.max(0, z - 60) * 0.12;
  return h;
};
/** the ground is drawn as a net of squares (`X.soil` in ground.ts): x0, z0, x1, z1 and the width of a square */
export const NET: [number, number, number, number] = [-120, -120, 150, 66],
  MESH = 3;
const NX = (NET[2] - NET[0]) / MESH,
  NZ = (NET[3] - NET[1]) / MESH;
let net: Float32Array | null = null;
/** How high the ground is. Feet, trees and paths stand on the net as it is drawn, not on the curve it was made from: on the hill they are a foot apart */
export const height = (x: number, z: number) => {
  const u = (x - NET[0]) / MESH,
    v = (z - NET[1]) / MESH,
    i = Math.floor(u),
    j = Math.floor(v);
  if (i < 0 || j < 0 || i >= NX || j >= NZ) return shape(x, z);
  if (!net) {
    net = new Float32Array((NX + 1) * (NZ + 1));
    for (let q = 0; q <= NZ; q++) for (let p = 0; p <= NX; p++) net[q * (NX + 1) + p] = shape(NET[0] + p * MESH, NET[1] + q * MESH);
  }
  const k = j * (NX + 1) + i,
    a = net[k],
    d = net[k + NX + 2],
    fx = u - i,
    fz = v - j;
  /* each square is two triangles, folded from corner (i, j) to the one across */
  if (fz > fx) {
    const c = net[k + NX + 1];
    return a + fz * (c - a) + fx * (d - c);
  }
  const c = net[k + 1];
  return a + fx * (c - a) + fz * (d - c);
};
/** the open slope: 1 on the grass of the run, 0 in the woods. It widens towards the town, so that the overlook sees all of it */
export const run = (x: number, z: number) => {
  if (z > -30 || z < -98) return 0;
  const k = (z - VIEW.z) / (-34 - VIEW.z),
    a = -15 - 38 * Math.max(0, k),
    c = 17 + 44 * Math.max(0, k);
  return smooth(a - 4, a + 2, x) * smooth(c + 4, c - 2, x) * smooth(-97, -91, z);
};
/** 1 on the hill proper, 0 along Third Street and School Street */
export const onHill = (x: number, z: number) => smooth(-54, -12, x) * (1 - 0.86 * smooth(50, 82, x)) * smooth(-36, -60, z);
/** would something with its top at height y hide the street from the overlook? */
export const hides = (x: number, z: number, y: number) => {
  if (z < VIEW.z || z > -14) return false;
  const k = (z - VIEW.z) / (-12 - VIEW.z),
    /* where a line from the overlook through this place meets Main Street */
    X = VIEW.x + (x - VIEW.x) / Math.max(k, 0.02);
  return X > -86 && X < 104 && y > VIEW.y + 1.6 + (5 - VIEW.y - 1.6) * k - 0.4;
};
export const BOUNDS: [number, number, number, number] = [-104, -93, 134, 76.5];
