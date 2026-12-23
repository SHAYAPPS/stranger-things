// The plan of the drive-in. The road is behind you (-z) and up; the field goes down towards the lake (+z), and at the bottom of it stands the
// screen with its back to the water. Everybody who ever parked here looked at a picture with a lake behind it.
import * as THREE from 'three';
import { clamp, fbm, lerp, PI, smooth } from '../../core/util';
/** the white part: middle, lower edge above the ground under it, width, height */
export const SCREEN = { x: 0, up: 4.3, z: 40, w: 23.4, h: 10.4 };
/** where the picture comes from: a hut in the middle of the field, a little lower than the cars */
export const BOOTH = { x: 0, z: -12.7, w: 4.4, d: 4.6, h: 2.75 };
/** the snack bar, out at the side: its door looks across the field */
export const BAR = { x: -34.6, z: -11.4, w: 11.4, d: 6.6, h: 3, yaw: PI / 2 };
export const HUT = { x: 14, z: -41.5 };
export const ROAD_Z = -53;
/** boards all along the lake side, with one gap in them */
export const FENCE_Z = 46.4;
export const GAP = { x0: -25, x1: -16.5 };
/** the boards along the road, with a way in and a way out */
export const WALL_Z = -48.2;
export const IN = { x0: 7.6, x1: 13.4 },
  OUT = { x0: -17.4, x1: -12 };
export const WATER = -2.7;
/** how far each row is from the screen, and how many places it has. That makes 39 posts, and one more by the fence. Every winter he paints them again, each row in its own color */
export const ROWS: { l: string; r: number; n: number; gap: number; col: string; hole?: boolean }[] = [
  { l: 'A', r: 21, n: 5, gap: 5.6, col: '#b8402e' },
  { l: 'B', r: 30, n: 6, gap: 6, col: '#cf7a2c' },
  { l: 'C', r: 39, n: 6, gap: 6.4, col: '#d0aa3a' },
  { l: 'D', r: 48, n: 8, gap: 6.2, col: '#4f8a58' },
  { l: 'E', r: 57, n: 7, gap: 7, col: '#3f7a94', hole: true },
  { l: 'F', r: 66, n: 8, gap: 6.8, col: '#9aa8c4' },
];
/** the angle at which a row ends, seen from the screen, and `more` metres beyond that */
export const rowEnd = (i: number, more = 0) => ((ROWS[i].n / 2 + 0.55) * ROWS[i].gap + more) / ROWS[i].r;
/** a place in the field as the cars know it: distance from the screen, and the angle */
export const polar = (r: number, a: number): [number, number] => [SCREEN.x + Math.sin(a) * r, SCREEN.z - Math.cos(a) * r];
const flat = (x: number, z: number, cx: number, cz: number, w: number, d: number, soft: number) =>
  1 - smooth(0, soft, Math.hypot(Math.max(0, Math.abs(x - cx) - w / 2), Math.max(0, Math.abs(z - cz) - d / 2)));
/** the ground without its waves */
const base = (z: number) => 6.2 * (1 - clamp((z + 50) / 93)) - 4.6 * smooth(47.6, 63, z) - 0.02 * Math.max(0, z - 63);
/** one hump for every row: the front wheels stand on it, and the windshield looks up */
const humps = (x: number, z: number) => {
  const d = Math.hypot(x - SCREEN.x, z - SCREEN.z),
    a = Math.abs(Math.atan2(x - SCREEN.x, SCREEN.z - z));
  let h = 0;
  for (const q of ROWS) {
    const u = d - q.r;
    if (u < -3 || u > 6) continue;
    const e = rowEnd(ROWS.indexOf(q));
    h += 0.44 * Math.exp(-Math.pow(u > 0 ? u / 2.1 : u / 1.05, 2)) * (1 - smooth(e - 0.03, e + 0.05, a));
  }
  return z > 34 ? 0 : h;
};
export const PADS: [number, number, number, number][] = [
  [BOOTH.x, BOOTH.z, BOOTH.w + 1.6, BOOTH.d + 1.6],
  [BAR.x + 0.8, BAR.z, BAR.d + 4.4, BAR.w + 1.4],
  [HUT.x, HUT.z, 3, 3],
];
const raw = (x: number, z: number) =>
  base(z) +
  humps(x, z) +
  0.34 * (fbm(x * 0.05 + 3, z * 0.05, 3) - 0.5) +
  1.5 * smooth(34, 52, Math.abs(x)) * (1 - smooth(30, 50, z)) * fbm(x * 0.07, z * 0.07 + 5, 3);
const padY = PADS.map(([x, z]) => base(z) + 0.05 * Math.sin(x));
/** height of the ground */
export const ground = (x: number, z: number) => {
  let y = raw(x, z);
  PADS.forEach(([cx, cz, w, d], i) => {
    const k = flat(x, z, cx, cz, w, d, 1.7);
    if (k > 0) y = lerp(y, padY[i], k);
  });
  /* the road at the top, and the lane that comes in from it */
  const rd = smooth(4.6, 3.2, Math.abs(z - ROAD_Z));
  return rd ? lerp(y, 6.2, rd) : y;
};
export interface Post {
  /** "F7": the row, and the number, counted from the left by somebody who is watching the picture */
  id: string;
  row: string;
  n: number;
  /** its foot */
  p: [number, number, number];
  /** the way its speaker looks: at the people in the car, not at the picture */
  yaw: number;
}
/** height of a speaker over the foot of its post, and how far it stands out from it */
export const HANG = { h: 1.08, out: 0.16 };
/** all forty. The last one is Wally's own, by the gap in the fence */
export const POSTS: Post[] = (() => {
  const o: Post[] = [];
  for (const q of ROWS) {
    let xs: number[] = [];
    for (let i = 0; i < q.n; i++) xs.push(((q.n - 1) / 2 - i) * q.gap);
    /* nobody parks right behind the booth: there is nothing to see there but the back of Wally */
    if (q.hole) xs = xs.filter((x) => Math.abs(x) > 1);
    xs.forEach((s, i) => {
      const a = s / q.r,
        r = q.r + 1.35,
        x = SCREEN.x + Math.sin(a) * r,
        z = SCREEN.z - Math.cos(a) * r;
      o.push({ id: q.l + (i + 1), row: q.l, n: i + 1, p: [x, ground(x, z), z], yaw: PI - a + 0.35 * Math.sin(i * 2.3 + q.r) });
    });
  }
  const lx = -20.6,
    lz = 44.9;
  o.push({ id: 'W', row: '', n: 40, p: [lx, ground(lx, lz), lz], yaw: PI + 0.5 });
  return o;
})();
export const post = (id: string) => POSTS.find((p) => p.id === id)!;
/** from the gate to the fence, each one within hearing of the last. For whoever wants a trail */
export const TRAIL = ['F6', 'F3', 'E5', 'D3', 'C4', 'B2', 'A5', 'W'];
/** the same as places in POSTS, the way `whisperers` in src/play/mini/speaker.ts wants them */
export const WAY = TRAIL.map((id) => POSTS.findIndex((p) => p.id === id));
export const at = (x: number, z: number, h = 0) => new THREE.Vector3(x, ground(x, z) + h, z);
