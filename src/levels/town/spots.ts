// Places for things to find, places for bottles, places to stand that belong to nothing else. All in world coordinates; `null` = on the ground.
//
//   w.marks.spot1 ...   a thing lies exactly there and looks along the yaw. What is around each of them is written next to it (and in the handbook)
//   w.obj.bottles       twenty-two places where somebody has left a bottle: { p, yaw, lie, at }. Nothing lies there until a scene puts something there
import { PI, V } from '../../core/util';
import { height, VIEW, type Town } from './plan';
type Spot = [x: number, y: number | null, z: number, yaw: number, where: string];
const UP = VIEW.y + 0.16;
/** high and low, in front and behind. Every one can be reached on foot by a child of ten */
export const SPOTS: Spot[] = [
  /*  1 */ [-3.1, UP, -89.7, 0.6, 'the overlook, in the corner of the deck behind the carved bench'],
  /*  2 */ [44.4, 12.98, -67.2, 0.4, 'right under the water tower'],
  /*  3 */ [62.2, 10.62, -70.2, 2.6, "behind the county's heap of sand"],
  /*  4 */ [-12.4, null, -38.6, 1.2, 'beside the hut of the rope tow'],
  /*  5 */ [23.4, null, -22.2, 0.5, 'at the foot of the path, by the arch'],
  /*  6 */ [-77.9, null, -23.6, 1.0, 'beside the church steps'],
  /*  7 */ [-91.0, null, -42.6, PI / 2, 'by the back door of the radio station'],
  /*  8 */ [-75.62, 0.42, -12.95, PI / 2, 'on the car seat in front of the garage'],
  /*  9 */ [-91.2, null, -11.0, 0.3, "in Ray's yard, between the two tarps"],
  /* 10 */ [-19.1, 0.2, -20.6, 0, 'on the floor of the telephone booth on Main Street'],
  /* 11 */ [60.0, 0.06, 44.8, PI, 'on the floor of the booth on the promenade'],
  /* 12 */ [15.0, 1.42, -19.72, 0.2, 'on top of the newspaper box'],
  /* 13 */ [40.4, 0.14, -19.95, 0.9, 'behind the horse on the spring'],
  /* 14 */ [72.9, 0.36, -27.2, PI, 'behind the stone on the square'],
  /* 15 */ [74.1, null, 18.3, 2.4, 'in front of the mouth of the concrete sturgeon'],
  /* 16 */ [74.9, 0.34, 2.5, 0.8, 'on the merry-go-round'],
  /* 17 */ [31.6, 0.7, 54.6, PI, 'on the bandstand, behind the music stand'],
  /* 18 */ [-9.0, 1.0, 51.9, 0.3, "on Captain Lund's table"],
  /* 19 */ [12.95, 0.12, 74.9, 2.6, 'at the very end of the pier'],
  /* 20 */ [51.3, -0.21, 54.2, 0.4, 'on the stranded raft'],
  /* 21 */ [17.9, null, 56.2, 2.2, 'on the beach, between the log and the fire ring'],
  /* 22 */ [25.95, null, 6.0, 0, 'beside the bottle bank behind the bakery'],
  /* 23 */ [-18.6, 1.21, 6.2, 0.2, 'on the lid of a dumpster in the alley'],
  /* 24 */ [-43.2, null, 21.3, 0.8, 'beside the doghouse nobody has lived in for years'],
  /* 25 */ [-53.6, null, 30.4, 0.5, 'by the paddling pool, two houses west of the Makis'],
  /* 26 */ [1.6, null, 31.6, 0.3, 'by the sundial'],
  /* 27 */ [9.9, null, -26.8, 2.2, 'under the boat that has been for sale since 1974'],
  /* 28 */ [96.4, null, -22.6, -1.2, 'at the end of the bicycle rack at the school'],
  /* 29 */ [15.5, 1.0, 44.6, PI, 'on top of the stone from 1951'],
  /* 30 */ [130.9, null, 36.6, 2.0, 'at the foot of the sign that says how many people live here'],
  /* 31 */ [-101.5, 0.1, 46.9, 0, 'at the west end of the promenade'],
  /* 32 */ [48.6, null, -37.4, 0.2, 'behind the town hall'],
];
export interface BottleAt {
  /** where it stands, or lies */
  p: [number, number, number];
  yaw: number;
  /** on its side */
  lie?: boolean;
  at: string;
}
type Bottle = [x: number, y: number | null, z: number, lie: 0 | 1, at: string];
const BOTTLES: Bottle[] = [
  [-49.35, 0.14, -19.5, 0, 'beside the bin near the bank'],
  [27.1, 0.14, -19.55, 0, 'beside the bin near the arcade'],
  [-13.5, 0.14, -18.85, 1, 'under the second bench'],
  [51.55, 0.14, -18.85, 1, 'under the fourth bench'],
  [-18.35, 0.14, -20.3, 0, 'next to the telephone booth'],
  [-60.6, 0.14, -19.7, 1, 'behind the chalk horse'],
  [-57.9, null, 3.3, 0, 'behind the hockey goal'],
  [-37.0, null, 6.9, 1, 'between a dumpster and its boxes'],
  [7.25, null, 6.5, 0, 'by the dumpster behind the barber'],
  [46.3, null, 6.6, 1, 'behind the veterans'],
  [14.6, 0.14, -4.3, 0, 'beside the crate at the hobby shop'],
  [67.0, null, -20.4, 0, 'behind the notice board'],
  [77.0, null, -24.3, 1, 'under a bench on the square'],
  [59.9, null, 13.7, 1, 'under the swings'],
  [77.7, null, 4.2, 0, 'by the bench at the playground'],
  [35.6, 0.1, 54.4, 0, 'by the bandstand'],
  [6.3, 0.1, 48.15, 1, 'under a bench on the promenade'],
  [60.8, null, 45.2, 0, 'next to the other booth'],
  [10.95, 0.12, 71.5, 0, 'on the pier, against the rail'],
  [-76.6, null, -6.6, 0, 'at the corner of the garage'],
  [10.4, null, -22.6, 1, 'in the weeds by the boat'],
  [23.95, null, -30.6, 1, 'where the path begins'],
];
export function spots(T: Town) {
  const { w } = T;
  SPOTS.forEach(([x, y, z, yaw], i) => w.mark('spot' + (i + 1), x, z, yaw, y ?? w.phys.height(x, z) + 0.01));
  w.obj.spots = SPOTS.map((s) => s[4]);
  w.obj.bottles = BOTTLES.map(([x, y, z, lie, at], i): BottleAt => ({ p: [x, y ?? height(x, z) + 0.01, z], yaw: i * 1.7, lie: !!lie, at }));
  /* the way uphill, one mark at every other turn: for somebody who walks up there with you */
  w.mark('path', 25.3, -20.0, PI).mark('path.half', 16.4, -58.0, PI);
  void V;
}
