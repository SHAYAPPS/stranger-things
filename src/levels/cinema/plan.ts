// The plan both picture houses are built from. It is one plan: when they moved the town they moved the picture house, chair by chair.
// Inside a house you sit looking along +z. x = 0 is the middle, z = 0 the back wall of the hall, y = 0 the floor by the doors.
import * as THREE from 'three';
import { smooth } from '../../core/util';
export const HALL = {
  /** half the width, and how high */
  X: 4.8,
  H: 6.7,
  /** eight rows of three, six and three. Row 0 is the front one */
  rows: 8,
  side: 3,
  mid: 6,
  seat: 0.56,
  /** the back of the last row, and from one row to the next */
  z0: 2.41,
  pitch: 1,
  /** middle of an aisle */
  aisle: 2.3,
  stageZ: 12.7,
  stageY: 0.1,
  screenZ: 14.5,
  backZ: 15.3,
  /** the way out beside the stage, right-hand side of somebody who is watching */
  exitZ: 11.5,
};
/** the picture on the wall: middle, bottom, width, height */
export const PICTURE = { x: 0, y: 0.66, w: 6.72, h: 5.04 };
/** where the light comes out of the wall */
export const LENS = new THREE.Vector3(0, 4.42, 0.12);
/** the booth: one floor up, behind the back wall */
export const BOOTH = { y: 3.1, h: 2.5, x0: -2.7, x1: 3.5, z0: -4.3, z1: -0.24 };
/** the foyer, below it */
export const FOYER = { x: 4.8, z0: -6.1, z1: -0.24, h: 2.86 };
/** the hall's floor goes down towards the screen */
export const slope = (z: number) => -0.86 * smooth(1.6, 11.4, z) * (z > 0 ? 1 : 0);
/** the back of row r (0 = front) */
export const rowZ = (r: number) => HALL.z0 + (HALL.rows - 1 - r) * HALL.pitch;
export interface Seat {
  /** 0..95, from the front, left to right for somebody who is watching */
  i: number;
  row: number;
  n: number;
  x: number;
  z: number;
  y: number;
  /** -1: nearer the left aisle, 1: the right one */
  way: -1 | 1;
}
/* somebody who looks along +z has +x on the left */
export const SEATS: Seat[] = (() => {
  const o: Seat[] = [],
    { side, mid, seat, aisle } = HALL,
    m = (mid * seat) / 2,
    edge = aisle + 0.625;
  for (let r = 0; r < HALL.rows; r++) {
    const z = rowZ(r),
      y = slope(z + 0.3);
    const xs = [
      ...Array.from({ length: side }, (_, k) => edge + (side - 0.5 - k) * seat),
      ...Array.from({ length: mid }, (_, k) => m - (k + 0.5) * seat),
      ...Array.from({ length: side }, (_, k) => -edge - (k + 0.5) * seat),
    ];
    xs.forEach((x, n) => o.push({ i: o.length, row: r, n, x, z, y, way: x > 0 ? -1 : 1 }));
  }
  return o;
})();
export const PER_ROW = HALL.side * 2 + HALL.mid;
/** the seat called B7: row letter from the front, number from the left */
export const seatName = (s: Seat) => 'ABCDEFGH'[s.row] + (s.n + 1);
export interface House {
  id: 'lyric' | 'vista';
  /** where this house stands in the level */
  o: THREE.Vector3;
  deep: boolean;
}
