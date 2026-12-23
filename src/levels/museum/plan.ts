// Where everything is, upstairs in the town hall. x runs from the glass schoolroom (west) to the stairs (east), z from the back wall (north) to the
// windows (south). Room A is x 0 to 9, room B x -7.6 to -0.2. The sun stands low in the west-south-west.
import type * as THREE from 'three';
import type { World } from '../../core/world';
import type { Builder } from '../../gfx/builder';
import type { Shell } from '../school/shell';
import type { Sheet } from '../school/sheet';
import type { Glass } from './glass';
export const H = 3.15,
  /** ends of the two rooms: x, and z of the long walls */
  A0 = 0,
  A1 = 9,
  B0 = -7.6,
  B1 = -0.2,
  N0 = -3.8,
  S0 = 3.8,
  /** the ground floor of the town hall, as far as we can see it */
  LOW = -3.1;
/** the way from one room to the other, and the door to the stairs: middle and width along z */
export const GAP = { z: 2.05, w: 2.2, h: 2.5 },
  DOOR = { z: 1.35, w: 1.4, h: 2.3 },
  /** down to the archive, in the west wall */
  DEEP = { z: 2.53, w: 0.85, h: 2.05 };
/** windows: where their middle is, how wide, from y0 to y1. `s` in the south wall (x), `w` in the west wall (z) */
export const WIN = { y0: 0.95, y1: 2.62, a: [1.5, 3.6], aw: 1.3, b: [-6.45, -1.95], bw: [1.0, 1.3], west: 0.75, ww: 1.5 };
/** the long case by the back wall of room A */
export const LONG = { x: 5.02, z: -3.45, w: 3.0, d: 0.66, y: 0.5, top: 1.68 };
/** the glass schoolroom: x0, x1, its glass front, its floor, its lintel */
export const CLASS = { x0: -6.75, x1: -2.05, z: -1.2, y: 0.12, h: 2.36 };
/** the door in the glass front, and the aisle behind it */
export const FRONT = { x: -4.42, w: 1.16, h: 2.08 };
/** where the four desks stand (their seats) */
export const DESKS: [number, number][] = [
  [-5.5, -2.18],
  [-3.34, -2.18],
  [-5.2, -3.24],
  [-3.64, -3.24],
];
/** the valley */
export const VALLEY = { x: 3.1, z: 0.3, w: 2.5, d: 1.36, y: 0.78 };
/** 'thu': Thursday the 23rd of October 1986, late in the afternoon. 'after': a morning in November, when everything has been put right */
export type Day = 'thu' | 'after';
export type AreaName = 'a' | 'north' | 'b' | 'case' | 'stairs' | 'deep' | 'out';
export interface Ctx {
  w: World;
  sh: Shell;
  art: Sheet;
  day: Day;
  glass: Glass;
  areas: Partial<Record<AreaName, { g: THREE.Object3D; see: (c: THREE.Vector3) => boolean }[]>>;
  /** build part of the place with its own builder. It is drawn only when `see` says so */
  area(n: AreaName, see: (c: THREE.Vector3) => boolean, f: (b: Builder) => void): void;
}
