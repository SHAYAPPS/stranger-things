// Where everything is. x runs from the gym (west) to the front doors (east), z from the office (north) to the lake (south).
import type * as THREE from 'three';
import type { World } from '../../core/world';
import type { Builder } from '../../gfx/builder';
import type { Sheet } from './sheet';
import type { SelfDoor, Shell } from './shell';
import type { Day } from './art';
/** ceiling height, west and east end of the corridor, its north and south wall */
export const H = 3.05,
  W0 = -18,
  E0 = 12,
  N0 = -3.2,
  /** ground outside, three steps down */
  OUT = -0.45;
/** the sixth grade, the fourth grade, the office: x0, z0, x1, z1 */
export const SIXTH = [-17.6, 0.16, -8.8, 8] as const,
  FOURTH = [-4.6, 0.16, 4.4, 8] as const,
  OFFICE = [5.08, -9, 11.85, -3.36] as const;
export type AreaName = 'corridor' | 'six' | 'four' | 'office' | 'gym' | 'yard' | 'south';
export interface Area {
  g: THREE.Object3D;
  /** can anything in it be seen from where the camera is? */
  see: (c: THREE.Vector3) => boolean;
}
export interface Ctx {
  w: World;
  sh: Shell;
  art: Sheet;
  day: Day;
  mon: boolean;
  /** build part of the school with its own builder. It is drawn only when `see` says so */
  area(n: AreaName, see: Area['see'], f: (b: Builder) => void): void;
  areas: Partial<Record<AreaName, Area[]>>;
  doors: Record<string, SelfDoor>;
}
/** desks of the sixth grade: x, z. Everybody looks west, at the screen. Front row first, from the window side (their left) to the door side */
export const SIX_SEATS: [number, number][] = [];
for (const x of [-15.3, -14.2, -13.1, -12, -10.9]) for (const z of [6.75, 5.45, 2.75, 1.45]) SIX_SEATS.push([x, z]);
/** chairs of the fourth grade: x, z. Everybody looks east, at Mr. Ostrander. Front row first, from the door side to the window side */
export const FOUR_SEATS: [number, number][] = [];
for (const x of [1.15, 0.05, -1.05, -2.15, -3.25]) for (const z of [2.15, 2.75, 5.35, 5.95]) FOUR_SEATS.push([x, z]);
/** who sits where, by the place in the roll book (see FOUR and SIX in pupils.ts). -1: nobody */
export const FOUR_PLAN = [4, 13, 9, 0, 2, 10, 5, 11, 15, 18, 8, 17, 6, 1, 14, 19, 3, 16, 12, 7],
  /** 6 is June, 16 is Dez; the last desk by the door has been empty since September */
  SIX_PLAN = [2, 9, 11, 4, 0, 12, 13, 7, 8, 1, 6, 16, 14, 17, 5, 3, 18, 15, 10, -1];
