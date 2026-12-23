// The lamp without moths: where it stands on which day. Every step is nearer to the Makis' gate at (-28.4, 34). The street, the loft's window, the red
// pins on Dez's map and the find itself all read this one table; nobody else puts up a lamp without moths, and every honest lamp has some (kit/glows.ts).
import type { Day } from '../../kit/current';
export interface LampStep {
  /** the scene it belongs to (SEASON.md) */
  scene: string;
  ep: number;
  day: Day;
  /** x, z in the plan of the town, and the way its arm points */
  at: [x: number, z: number, yaw: number];
  /** height of the ground there: sidewalks on Main Street are 0.14 up */
  y: number;
  /** lit or not. By day it is never lit, until somebody has looked at it for three seconds: then it comes on for half a second */
  lit: boolean;
  /** it is not in the open street: the History Room has it under glass, the Whitlocks see it through a gap in the curtain */
  inside?: 'model' | 'curtain';
  /** what it needs besides standing there */
  note?: string;
}
const SOUTH = Math.PI,
  NORTH = 0;
/** eight steps, one an episode: 93, 85, 69, 51, 37, 27, 18 and 11 metres */
export const LAMP_STEPS: LampStep[] = [
  { scene: 'three-dollars', ep: 1, day: 'mon', at: [55.6, -6.98, SOUTH], y: 0.14, lit: false, note: 'Toby counts ten lamps and one, and he is right' },
  {
    scene: 'everything-beeps',
    ep: 2,
    day: 'tue',
    at: [45.8, -6.98, SOUTH],
    y: 0.14,
    lit: true,
    note: 'out of the round window of the loft, at dusk',
  },
  {
    scene: 'have-you-seen-him',
    ep: 3,
    day: 'wed',
    at: [26.8, -6.98, SOUTH],
    y: 0.14,
    lit: false,
    note: 'what Posy has been waving at since Tuesday',
  },
  {
    scene: 'please-do-not-touch',
    ep: 4,
    day: 'thu',
    at: [2.5, -6.98, SOUTH],
    y: 0.14,
    lit: true,
    inside: 'model',
    note: 'in Onni’s model of the valley, as high as a thumbnail',
  },
  { scene: 'forty-lanterns', ep: 5, day: 'thu', at: [-7.6, 36, NORTH], y: 0, lit: true, inside: 'curtain', note: 'the only one anybody mentions' },
  {
    scene: 'one-with-your-name-on-it',
    ep: 6,
    day: 'fri',
    at: [-40.2, 9.2, SOUTH],
    y: 0,
    lit: true,
    note: 'in the slit between Rose’s and Sound Barn',
  },
  { scene: 'by-the-door', ep: 7, day: 'sat', at: [-14.4, 44.6, SOUTH], y: 0, lit: true, note: 'across the road, out of the window' },
  { scene: 'everybodys-home', ep: 8, day: 'sun', at: [-30, 44.6, SOUTH], y: 0, lit: false, note: 'bent, dark, one moth asleep on the glass' },
];
/** where it stands on the ride home on Monday: the same evening, a few houses on */
export const LAMP_RIDE_HOME: [number, number, number] = [47, 44.6, SOUTH];
/** the one to put up in `town(v)` on this day, or none: on Tuesday night it is not a lamp, it is the thing itself at the end of the alley */
export const lampFor = (v: string, day: Day): LampStep | null =>
  v === 'dusk' && day === 'mon'
    ? { ...LAMP_STEPS[0], at: LAMP_RIDE_HOME, y: 0, lit: true }
    : v === 'night' && day === 'tue'
      ? null
      : v === 'fest'
        ? LAMP_STEPS[5]
        : v === 'late'
          ? LAMP_STEPS[6]
          : v === 'final' || v === 'dawn' || v === 'after'
            ? LAMP_STEPS[7]
            : (LAMP_STEPS.find((l) => l.day === day) ?? null);
/** how far away it is still honest to notice it: beyond this, real lamps lose their moths too */
export const LAMP_NEAR = 60;
