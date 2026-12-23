// The Makis' house: its measures, and what is different from one day to the next.
//
//          back yard, -z
//   ┌─────────────┬───────┬─────────┐ -4.2     x: -5 .. -0.9 .. 1.9 .. 5
//   │   kitchen   │ hall  │ washroom│          upstairs the same walls: the children's room over living room and kitchen,
//   │             │ stairs├─────────┤ -1.7     the landing over the hall, the bedroom over the three small rooms
//   ├──   ────────┤   ▲   │  sauna  │
//   │ living room │   │   ├─────────┤  0.4
//   │             │       │  piano  │
//   └─────────────┴─ door ┴─────────┘  4.2
//          porch, road, lake, +z
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import type { World } from '../../core/world';
import type { Sheet } from '../../kit/paper';
import { wood } from '../../kit/base';
import type { Day as Date } from '../../kit/current';
/** ceiling downstairs, floor upstairs, ceiling upstairs above that floor, the ground outside */
export const H = 2.62,
  U = 2.86,
  UH = 2.4,
  GY = -0.55;
/** where the walls are, for whoever builds next door */
export const X = { left: -5, hall: -0.9, stair: 1.9, right: 5 },
  Z = { back: -4.2, sauna: -1.7, kitchen: -0.2, piano: 0.4, front: 4.2 };
export type Light = 'evening' | 'night' | 'day' | 'home' | 'dawn' | 'title';
/** which day it is. The names on the left are what `house()` takes; `evening`, `night`, `day`, `home`, `dawn` are the ones the first scenes used */
export type HouseV =
  'evening' | 'eve' | 'mon' | 'night' | 'day' | 'tue' | 'wed' | 'home' | 'sundown' | 'sat' | 'midnight' | 'dawn' | 'sun' | 'week' | 'title' | 'kit';
export interface Day {
  /** whose newspaper lies on the table */
  date: Date;
  light: Light;
  /** nights counted on the kitchen calendar */
  n: number;
  /** what the clock in the hall and the one on the stove say */
  clock: [number, number];
  /** tags of the lamps that are on */
  lamps: string[];
  tv?: 'six' | 'goodnight6';
  /** the video recorder flashes 12:00 until somebody comes home who can set it */
  vcr?: string;
  table: 'supper' | 'kept' | 'toast' | 'three' | 'many' | 'plan' | 'cleared' | 'morning' | 'five';
  couch?: 'slept' | 'folded';
  /** toothbrushes in the glass */
  brushes: 3 | 4 | 5;
  /** posters with his face on them: a stack to put up, or a stack that has been taken down */
  posters?: 'up' | 'down';
  /** dishes from the neighbors, and pies */
  dishes: number;
  pies: number;
  /** Wren's coat in the sink */
  coat?: boolean;
  /** somebody sleeps on June's floor */
  guest?: boolean;
  /** Saturday is sauna night */
  sauna?: boolean;
  /** the middle of the waltz has been written in */
  whole?: boolean;
  /** Toby has slept in his bed */
  toby?: boolean;
  /** she is home */
  mom?: boolean;
}
const EVE: Day = {
    date: 'mon',
    light: 'evening',
    n: 726,
    clock: [6, 31],
    lamps: ['lamps', 'uplamp', 'desk', 'wash'],
    tv: 'six',
    table: 'supper',
    brushes: 3,
    dishes: 0,
    pies: 0,
  },
  NIGHT: Day = { ...EVE, light: 'night', clock: [3, 12], lamps: ['desk'], tv: 'goodnight6', table: 'kept', couch: 'slept' },
  TUE: Day = {
    ...EVE,
    date: 'tue',
    light: 'day',
    n: 727,
    clock: [8, 5],
    lamps: [],
    table: 'toast',
    couch: 'folded',
    brushes: 4,
    coat: true,
    guest: true,
  },
  WED: Day = {
    ...EVE,
    date: 'wed',
    light: 'night',
    n: 728,
    clock: [9, 40],
    lamps: ['lamps', 'uplamp', 'desk', 'wash'],
    tv: undefined,
    table: 'three',
    couch: 'folded',
    brushes: 4,
    posters: 'up',
    dishes: 4,
    guest: true,
  },
  SAT: Day = {
    ...EVE,
    date: 'sat',
    n: 731,
    clock: [10, 2],
    tv: undefined,
    table: 'plan',
    brushes: 4,
    posters: 'down',
    dishes: 9,
    pies: 9,
    guest: true,
    sauna: true,
    whole: true,
    toby: true,
  },
  SUN: Day = {
    date: 'sun',
    light: 'dawn',
    n: 732,
    clock: [7, 5],
    lamps: [],
    vcr: '7:05',
    table: 'morning',
    brushes: 4,
    posters: 'down',
    dishes: 5,
    pies: 4,
    whole: true,
    toby: true,
    mom: true,
  };
/** the Friday after. Nothing is counted any more, and five people live here */
const WEEK: Day = {
  ...EVE,
  date: 'week',
  n: 732,
  clock: [5, 52],
  vcr: '5:52',
  table: 'five',
  brushes: 5,
  dishes: 3,
  pies: 2,
  guest: true,
  whole: true,
  toby: true,
  mom: true,
};
export const DAYS: Record<Exclude<HouseV, 'kit'>, Day> = {
  evening: EVE,
  eve: EVE,
  mon: EVE,
  night: NIGHT,
  day: TUE,
  tue: TUE,
  wed: WED,
  home: { ...SAT, light: 'home', clock: [10, 40], lamps: [], table: 'many', pies: 1, sauna: false },
  sundown: { ...SAT, clock: [6, 47], table: 'supper', pies: 8 },
  sat: SAT,
  midnight: { ...SAT, light: 'night', clock: [0, 30], lamps: ['desk', 'hall'], table: 'cleared', sauna: false },
  dawn: SUN,
  sun: SUN,
  week: WEEK,
  title: { ...NIGHT, light: 'title', tv: undefined },
};
export interface Ctx {
  w: World;
  d: Day;
  S: Sheet;
  /** daylight comes in */
  dayish: boolean;
}
export type Room = 'out' | 'living' | 'kitchen' | 'hall' | 'stairs' | 'piano' | 'washroom' | 'sauna' | 'kids' | 'landing' | 'bedroom';
/** which room you stand in: x, z and the height of your feet */
export function roomAt(x: number, y: number, z: number): Room {
  if (Math.abs(x) > 5.05 || Math.abs(z) > 4.25) return 'out';
  if (x > 1 && x < 1.9 && z > -2.3 && z < 2 && y > 0.1 && y < U - 0.1) return 'stairs';
  if (y > U * 0.6) return x < -0.95 ? 'kids' : x < 1.95 ? 'landing' : 'bedroom';
  if (x < -0.9) return z < -0.2 ? 'kitchen' : 'living';
  return x < 1.9 ? 'hall' : z > 0.4 ? 'piano' : z < -1.7 ? 'washroom' : 'sauna';
}
/** a part of the house with meshes of its own, so that it need not be drawn while nobody can see it. Lamps, doors and signs built inside belong to it */
export function part(w: World, f: () => void) {
  const g = new THREE.Group(),
    was = w.b,
    n = w.scene.children.length,
    l = w.lights.length;
  w.b = new Builder(w.phys);
  f();
  w.b.build(g);
  w.b = was;
  for (const o of w.scene.children.slice(n)) g.add(o);
  w.scene.add(g);
  return { g, lights: w.lights.slice(l) };
}
export type Part = ReturnType<typeof part>;
/** something off the sheet in a wooden frame, on a wall at (x, y, z) that is looked at along `yaw`; W is the width of the picture */
export function frame({ w, S }: Ctx, x: number, y: number, z: number, yaw: number, W: number, name: string, col: string, deep = 0.024) {
  const b = w.b,
    h = W / S.ratio(name);
  b.push().t(x, y, z).ry(yaw);
  b.use(wood(), col);
  b.box(0, -h / 2 - 0.028, deep / 2, W + 0.056, h + 0.056, deep, { r: 0.006 });
  S.pic(b, name, 0, 0, deep + 0.0012, W);
  b.pop();
}
