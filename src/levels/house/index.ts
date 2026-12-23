// 114 Shoreline Road: the Makis' house. Its front door faces the lake (+z), and the porch light is always on.
// What is where: `plan.ts` (measures, days) · `shell.ts` (walls, porch, yard) · `down.ts` (living room, kitchen, hall) · `right.ts` (piano, washroom, sauna) ·
// `up.ts` (children's room, landing, bedroom) · `table.ts` (plates) · `papers.ts` (everything on paper) · `tv.ts` · `life.ts` (what can be touched) · `waltz.ts`.
// The page for people who set scenes in it is docs/handbook/house.md.
import * as THREE from 'three';
import { World, Env, type LightDef } from '../../core/world';
import { E } from '../../core/engine';
import * as N from '../../kit/int';
import { PI, smooth } from '../../core/util';
import { DAYS, GY, HouseV, Light, part, U, Z } from './plan';
import type { Ctx, Part } from './plan';
import { FAMS, makiPapers } from './papers';
import { back, front, outside, porch, walls } from './shell';
import { hall, kitchen, living, pictures } from './down';
import { music, sauna, washroom } from './right';
import { bedroom, kids, landing } from './up';
import { showroom } from './showroom';
import { creak } from './life';
export type { HouseV } from './plan';
export { houseLife } from './life';
export { playPiano } from './waltz';
const nightSky = {
  top: '#0a1228',
  mid: '#182440',
  low: '#2c3450',
  stars: 0.6,
  cloud: 0.4,
  cloudCol: '#141c2e',
  cloudLit: '#343c58',
  moon: [-0.45, 0.42, 0.75],
  moonI: 1,
};
/** cold outside, not in: their breath can be seen on the porch. `cold`, `stock`, `shafts` and `high` belong to docs/handbook/graphics.md; what does not know them passes them over */
const out = (k: number) => (p: { x: number; z: number }) => (Math.abs(p.x) > 5 || Math.abs(p.z) > 4.2 ? k : 0);
const base = (o: any): Env => ({
  interior: true,
  fog: { c: '#141c2c', d: 0.004, max: 0.9 },
  hemi: { s: '#5a5a72', g: '#4a3a2c', i: 0.6 },
  env: 0.4,
  rim: '#3a3a50',
  amb: 'house',
  ...o,
});
const ENV: Record<Light, Env> = {
  evening: base({
    sky: { top: '#1a2448', mid: '#5a4668', low: '#a86a60', stars: 0.3, cloud: 0.6, cloudCol: '#2c2848', cloudLit: '#8a5060' },
    fog: { c: '#3a3450', d: 0.006, max: 0.9 },
    sun: { c: '#8a80c0', i: 0.5, dir: [-0.6, 0.5, 0.7] },
    hemi: { s: '#8a7c88', g: '#7a5c40', i: 0.95 },
    cold: out(0.5),
    post: { stock: 'home', exposure: 1.12, bloom: 0.42, sat: 1.06, shadow: '#7a7c8c', high: '#92846e', vig: 0.42 },
  }),
  night: base({
    sky: nightSky,
    sun: { c: '#8fb0e8', i: 1.5, dir: [-0.5, 0.55, 0.75] },
    hemi: { s: '#46587e', g: '#30303a', i: 0.8 },
    wind: 0.7,
    wet: 0.1,
    amb: 'house',
    cold: out(0.8),
    post: { stock: 'night', exposure: 1.28, bloom: 0.6, sat: 1.0, shadow: '#6c7a94', high: '#90826c', vig: 0.55 },
  }),
  title: base({
    sky: nightSky,
    fog: { c: '#16203a', d: 0.012, max: 0.92 },
    sun: { c: '#8fb0e8', i: 1.3, dir: [-0.5, 0.55, 0.75] },
    hemi: { s: '#46587e', g: '#2c2c38', i: 0.95 },
    wind: 0.8,
    amb: 'night',
    interior: false,
    cold: out(0.8),
    post: { stock: 'night', exposure: 1.25, bloom: 0.7, sat: 1.02, shadow: '#6c7a94', high: '#96846a', vig: 0.5 },
  }),
  day: base({
    sky: { top: '#8a9aa4', mid: '#b8c0c0', low: '#d0d0c4', cloud: 1, cloudCol: '#949c9c', cloudLit: '#d8dcd4' },
    fog: { c: '#b0b8b8', d: 0.006, max: 0.9 },
    sun: { c: '#e8ece8', i: 2.6, dir: [-0.55, 0.62, 0.72] },
    hemi: { s: '#c4ccd0', g: '#8a7a64', i: 1.25 },
    env: 0.55,
    rim: '#2a3034',
    post: { stock: 'home', exposure: 1.0, bloom: 0.4, sat: 0.96, shadow: '#7c8488', high: '#8c8474', vig: 0.4 },
  }),
  home: base({
    sky: { top: '#5a86b4', mid: '#a8c4d4', low: '#f0dcb8', high: 0.6, cloud: 0.5, cloudCol: '#c0c8cc', cloudLit: '#fff4e0' },
    fog: { c: '#c4ccc8', d: 0.004, max: 0.85 },
    sun: { c: '#ffe0b0', i: 5.2, dir: [-0.62, 0.5, 0.68] },
    hemi: { s: '#c0ccd8', g: '#a08058', i: 1.1 },
    env: 0.55,
    rim: '#4a3c30',
    post: { stock: 'home', exposure: 0.98, bloom: 0.5, sat: 1.05, shadow: '#7e8290', high: '#948670', vig: 0.4 },
  }),
  dawn: base({
    sky: {
      top: '#5878a8',
      mid: '#f0b89c',
      low: '#ffd09a',
      sun: [0.55, 0.1, 0.83],
      sunCol: '#ffd8a8',
      sunSize: 0.9,
      cloud: 0.55,
      high: 0.7,
      cloudCol: '#a88a9c',
      cloudLit: '#ffcfa8',
    },
    fog: { c: '#d0b0a4', sun: '#ffd0a0', d: 0.007, max: 0.9 },
    sun: { c: '#ffc890', i: 4.6, dir: [0.55, 0.24, 0.83] },
    hemi: { s: '#b0b8d0', g: '#8a6c54', i: 1.15 },
    env: 0.6,
    rim: '#6a5048',
    amb: 'town',
    cold: out(0.8),
    post: { stock: 'home', shafts: 0.9, exposure: 1.0, bloom: 0.55, sat: 1.06, shadow: '#7c7e92', high: '#968470', vig: 0.4 },
  }),
};
/** 114 Shoreline Road. `v` is a day: eve, night, tue, wed, home, sundown, sat, midnight, sun (see `DAYS` in plan.ts); `title` is only its outside */
export function house(v: HouseV): World {
  if (v === 'kit') return showroom();
  const w = new World(0),
    d = DAYS[v],
    S = makiPapers(),
    dayish = d.light === 'day' || d.light === 'home' || d.light === 'dawn',
    c: Ctx = { w, d, S, dayish },
    o = w.obj;
  w.name = 'house';
  w.env = ENV[d.light];
  o.at = {} as Record<string, THREE.Vector3>;
  o.day = d;
  o.U = U;
  o.paper = S;
  w.phys.height = (x, z) => (Math.abs(x) < 5.2 && z > -4.4 && z < 4.3 ? -0.4 : GY - smooth(26, 34, z) * 1.6);
  w.phys.bounds = [-16, -11, 16, 15];
  w.surf = (x, z) =>
    z > 6.5 || z < -5.4 ? 'leaves' : z > 4.2 || z < -4.2 ? 'wood' : x < -0.9 ? (z < -0.2 ? 'tile' : 'carpet') : x > 1.9 && z < -1.7 ? 'tile' : 'wood';
  walls(c);
  porch(c);
  outside(c);
  // ---- doors. The scenes open the front and the back one; the others are everybody's
  o.front = new N.Door(w, 0.6, 0, 4.2, 0, { w: 0.92, h: 2.05, col: '#2f5a5a', dir: 1 });
  o.back = new N.Door(w, -1.45, 0, -4.2, 0, { w: 0.84, col: '#d8cfb8', glass: true, pane: true, dir: 1 });
  const inside = v !== 'title',
    ajar = (q: InstanceType<typeof N.Door>, k: number) => (q.snap(k), q);
  o.doors = {
    front: o.front,
    back: o.back,
    piano: ajar(new N.Door(w, 1.9, 0, 3.1, -PI / 2, { col: '#a8784c', use: true }), d.light === 'night' ? 0 : 1.38),
    wash: new N.Door(w, 1.9, 0, -3.3, -PI / 2, { col: '#d8cfb8', use: true }),
    sauna: new N.Door(w, 2.55, 0, -1.7, 0, { w: 0.7, h: 1.93, kind: 'sauna', use: true, dir: 1 }),
    bed: ajar(new N.Door(w, 1.9, U, -3.3, -PI / 2, { col: '#a8784c', use: true }), d.mom ? 1.3 : 0),
  };
  // ---- the rooms and the yard, in parts that are only drawn while somebody could see them
  const F = { front: part(w, () => front(c)), back: part(w, () => back(c)) };
  if (inside) {
    const R = {
      down: part(w, () => {
        living(c);
        kitchen(c);
        hall(c);
        lightIn(c, 'down');
      }),
      stairs: part(w, () => pictures(c)),
      piano: part(w, () => {
        music(c);
        lightIn(c, 'piano');
      }),
      bath: part(w, () => {
        washroom(c);
        sauna(c);
        lightIn(c, 'bath');
      }),
      up: part(w, () => {
        kids(c);
        landing(c);
        lightIn(c, 'up');
      }),
      bed: part(w, () => {
        bedroom(c);
        lightIn(c, 'bed');
      }),
    };
    /* under the lamps nobody sees the last of the sky throw a shadow: then only the walls keep it out */
    if (d.light === 'evening') for (const p of Object.values(R)) p.g.traverse((m) => (m.castShadow = false));
    const show = (p: Part, on: boolean, lit = on) => {
      p.g.visible = on;
      for (const l of p.lights) l.noPool = !lit;
    };
    o.rooms = { ...R, ...F };
    const sunny = (w.env.sun?.i ?? 0) > 1;
    let fresh = 40,
      was = false,
      hinge = 0,
      drawn = 0;
    o.see = (cam: THREE.PerspectiveCamera) => {
      const { x, y, z } = cam.position,
        D = o.doors as Record<string, InstanceType<typeof N.Door>>,
        open = (k: string) => Math.abs(D[k].a) > 0.004,
        out = z > 4.25 || z < -4.25 || Math.abs(x) > 5.05,
        high = y > 2.5,
        up = !out && (high || (y > 1.2 && x > 0.95 && x < 2 && z > -2.7 && z < 3.6)),
        t = Math.tan((cam.fov * PI) / 360),
        /* the stairwell joins the floors: from upstairs you see the hall if any ray of the picture goes down through it, and through the door before it */
        well = () => {
          if (y < U + 0.15) return x > -0.95 && x < 1.95;
          const gate = x < -0.9 ? [-0.9, -0.35, 0.75] : x > 1.9 ? [1.9, -3.85, -2.75] : null;
          if (x > 1.9 && !open('bed')) return false;
          for (let i = 0; i < 36; i++) {
            const px = 1.1 + (i % 3) * 0.35,
              pz = -2.25 + Math.floor(i / 3) * 0.386;
            if (gate) {
              const at = z + ((pz - z) * (gate[0] - x)) / (px - x);
              if (at < gate[1] || at > gate[2]) continue;
            }
            ray.set(px - x, U - y, pz - z).applyQuaternion(turn.copy(cam.quaternion).invert());
            if (ray.z < 0 && Math.abs(ray.x) < 0.25 - ray.z * t * cam.aspect && Math.abs(ray.y) < 0.25 - ray.z * t) return true;
          }
          return false;
        },
        down = out || !high || well(),
        low = !high || out;
      /* whether its lamps count depends on where you are, not on where you look: otherwise the landing would go dark when you turn your head */
      show(R.down, down, out || !high || (x > -0.95 && x < 1.95));
      R.stairs.g.visible = out || x < 1.9 || (high ? open('bed') : open('piano') || open('wash'));
      /* from the kitchen you never see the piano, nor from the living room the washroom */
      show(R.piano, down && (out ? z > 0 : (low && x > 1.9 && z > 0.4) || (open('piano') && z > -0.2)));
      show(R.bath, low && (out ? z < 0 || (x > 5 && z < 4) : (x > 1.9 && z < 0.4) || (open('wash') && (x > -0.9 || z < -0.2))));
      show(R.up, up && (x < 1.9 || open('bed')));
      show(R.bed, up && (x > 1.9 || open('bed')));
      for (const k of ['piano', 'wash', 'sauna']) D[k].g.visible = k === 'sauna' ? low : down;
      D.bed.g.visible = up || (low && x > -0.9 && x < 1.9);
      /* the lamps in the street light the street: in here they would only take the place of one of ours */
      for (const l of [...(o.streetLamps as LightDef[]), o.extraLamp?.light]) if (l) l.noPool = !out;
      // ---- does any corner of the picture look towards the road, or towards the back yard?
      let far = -9,
        near = 9;
      for (const i of [-1, 1])
        for (const k of [-1, 1]) {
          ray.set(i * t * cam.aspect, k * t, -1).applyQuaternion(cam.quaternion);
          far = Math.max(far, ray.z);
          near = Math.min(near, ray.z);
        }
      /* the sun shines in from the front, through the trees: where their shadows lie on the floor they have to stay */
      const blind = !out && low && x > 1.9 && z < 0.4 && !open('wash'),
        see = out ? z > 0 || far > 0 : !blind && (far > 0 || (sunny && (d.light === 'dawn' || z > Z.kitchen)));
      F.front.g.visible = see;
      F.back.g.visible = near < 0 || (out && z < 0);
      /* the porch lamp has a shadow of its own. It is drawn again only when something moves out there */
      const S = E.pool?.key.shadow,
        a = o.front.a as number,
        n = E.r?.info.render.frame ?? 0;
      if (see && !was) fresh = Math.max(fresh, 2);
      was = see;
      o.porchShadow =
        out ||
        !S?.map ||
        fresh > 0 ||
        (see && (a > 0.004 || Math.abs(a - hinge) > 1e-5 || w.actors.some((q) => q.root.visible && q.pos.z > 4 && q.pos.z < 12)));
      if (S && w.key && E.world === w) S.autoUpdate = o.porchShadow;
      if (fresh > 0 && n !== drawn) fresh--;
      drawn = n;
      hinge = a;
    };
    family(c);
  }
  /* the clock in the hall and the one on the stove. Ray turns them back on Saturday night, before he goes to bed */
  o.time = (h: number, m: number) => {
    o.hallClock?.set(h, m);
    o.stoveClock?.set(h, m);
  };
  marks(w);
  if (inside) creak(w);
  w.build();
  N.daylight(w);
  return w;
}
/* one hook for all houses there will ever be: it asks the one you are in what can be seen from here */
const ray = new THREE.Vector3(),
  turn = new THREE.Quaternion();
E.late.push(() => {
  const w = E.world;
  if (w?.name === 'house' && w.obj.see) w.obj.see(E.cam);
});
/** what comes in through the windows: x, y, z, how strong, how far; colors by the hour */
const WIN: Record<'down' | 'piano' | 'bath' | 'up' | 'bed', number[][]> = {
  down: [
    [-3.1, 1.7, -3.3, 9, 7],
    [-3, 1.6, 3.2, 10, 7],
    [0, 1.9, 3, 7, 7],
  ],
  piano: [[3.6, 1.7, 2.8, 9, 6.5]],
  bath: [[3.3, 1.8, -3.2, 6, 5]],
  up: [
    [-2.6, U + 1.5, 3, 9, 7],
    [-3, U + 1.5, -3, 8, 7],
  ],
  bed: [
    [3.4, U + 1.6, 2.8, 9, 7],
    [3.5, U + 1.6, -3, 7, 6],
  ],
};
function lightIn({ w, d }: Ctx, room: keyof typeof WIN) {
  const k = d.light;
  /* the lamps do the work in the evening; only the rooms without one get the last of the sky */
  if (k === 'evening' && room !== 'piano' && room !== 'bed') return;
  const [col, back, f] = (
    {
      evening: ['#a890b8', '#8a90c0', 0.62],
      night: ['#8ab0e0', '#8ab0e0', 0.6],
      day: ['#dfe8ec', '#e4e8e6', 1],
      home: ['#ffe4b8', '#ffe8c4', 1],
      dawn: ['#ffd8a8', '#f0dcc8', 1],
      title: ['#000', '#000', 0],
    } as Record<Light, [string, string, number]>
  )[k];
  for (const [x, y, z, i, r] of WIN[room]) {
    const hall = room === 'down' && x === 0;
    if (hall && k === 'night') w.light(0.1, 1.9, 2.6, '#ffb060', 5, 6, { tag: 'porchspill' });
    else w.light(x, y, z, z > 0 ? col : back, i * f, r, {});
    /* and in the last scene there is something for the switch to take away */
    if (hall && k === 'dawn') w.light(0.35, 1.8, 3.2, '#ffb060', 4, 5, { tag: 'porchspill' });
  }
}
/** the photographs on the walls are taken when the house has opened, of the people who live in it */
function family({ w, S, d }: Ctx) {
  const school = { back: '#5f7f92', fov: 26, d: 3.6, y: 1.42, ly: 1.12 };
  FAMS.forEach((year, i) => {
    /* June was six and Toby three on the first one; the last with their mother is from 1984 */
    const june = 1.1 + [0, 0.07, 0.13, 0.19, 0.25, 0.32, 0.4][i],
      toby = 0.9 + [0, 0.07, 0.13, 0.19, 0.25, 0.31, 0.37][i],
      four = year < 1985;
    N.photo(
      w,
      S,
      'fam' + year,
      [
        { id: 'ray', x: -0.42, z: -0.2, yaw: 0.16, e: four ? 'happy' : 'neutral' },
        ...(four ? [{ id: 'linnea', x: 0.2, z: -0.22, yaw: -0.1, e: 'happy' as const }] : []),
        {
          id: 'june',
          h: june,
          age: 6 + i,
          x: -0.12 - (four ? 0 : 0.08),
          z: 0.2,
          y: i < 2 ? 0.12 : 0,
          yaw: 0.05,
          e: year === 1983 ? 'happy' : 'neutral',
        },
        {
          id: 'toby',
          h: toby,
          age: 3 + i,
          x: 0.36 + (four ? 0 : 0.1),
          z: 0.24,
          y: i < 3 ? 0.16 : 0,
          yaw: -0.18,
          e: year > 1984 ? 'neutral' : 'happy',
        },
      ],
      { ...school, age: 0.55 - i * 0.05 },
    );
  });
  if (d.date === 'week')
    N.photo(
      w,
      S,
      'fam86b',
      [
        { id: 'ray', x: -0.5, z: -0.2, yaw: 0.18, e: 'happy' },
        { id: 'linnea', x: 0.2, z: -0.22, yaw: -0.06, e: 'happy' },
        { id: 'june', x: -0.24, z: 0.2, yaw: 0.1, e: 'smirk' },
        { id: 'wren', x: 0.16, z: 0.22, yaw: -0.02, e: 'happy' },
        { id: 'toby', x: 0.54, z: 0.24, yaw: -0.22, e: 'happy' },
      ],
      { ...school, y: 1.44, ly: 1.16, d: 3.9, age: 0 },
    );
  N.photo(
    w,
    S,
    'family',
    [
      { id: 'ray', x: -0.5, z: -0.2, yaw: 0.2, e: 'happy' },
      { id: 'linnea', x: 0.08, z: -0.18, yaw: 0.05, e: 'happy' },
      { id: 'june', h: 1.34, age: 10, x: -0.2, z: 0.24, yaw: 0.1, e: 'neutral' },
      { id: 'toby', h: 1.13, age: 7, x: 0.42, z: 0.22, yaw: -0.2, e: 'happy' },
    ],
    { back: '#8a9a78', d: 3.5, fov: 27, y: 1.42, ly: 1.13, age: 0.3 },
  );
  N.photo(w, S, 'nurse', [{ id: 'linnea', x: 0, z: 0, yaw: 0.2, e: 'happy' }], { back: '#a8b8b4', d: 1.7, fov: 24, y: 1.6, ly: 1.52, age: 0.35 });
  N.photo(
    w,
    S,
    'kids',
    [
      { id: 'june', h: 1.34, age: 10, x: -0.17, z: 0, yaw: 0.2, e: 'neutral' },
      { id: 'toby', h: 1.13, age: 7, x: 0.2, z: 0.08, yaw: -0.15, y: 0.1, e: 'happy' },
    ],
    { back: '#6a8a9a', d: 2.0, fov: 27, y: 1.24, ly: 1.12, age: 0.3 },
  );
  N.photo(
    w,
    S,
    'wedding',
    [
      { id: 'ray', x: -0.2, z: 0, yaw: 0.35, e: 'happy' },
      { id: 'linnea', x: 0.22, z: 0.02, yaw: -0.35, e: 'happy' },
    ],
    { back: '#b8c4c8', d: 2.5, fov: 24, y: 1.62, ly: 1.5, age: 0.8 },
  );
}
function marks(w: World) {
  w.mark('frontin', 0.5, 3.2, PI, 0)
    .mark('porch', 0.6, 5.4, 0, -0.02)
    .mark('porchgirl', 0.62, 5.55, PI, -0.02)
    .mark('walk', 0.6, 8.2, PI, GY)
    .mark('gate', 0.6, 12.6, PI, GY)
    .mark('street', 0.6, 15.6, PI, GY)
    .mark('swing', -3.4, 5.72, 0, -0.02)
    .mark('phone', -0.28, -1.0, -PI / 2, 0)
    .mark('hall', 0, 0.8, PI, 0)
    .mark('pegs', -0.12, 3.6, -PI / 2, 0)
    .mark('stairs', 1.45, 2.5, PI, 0)
    .mark('freezer', 0.05, -3.05, PI, 0)
    // kitchen
    .mark('dining', -3.1, -0.9, PI, 0)
    .mark('stove', -4.0, -2.75, -PI / 2, 0)
    .mark('sink', -3.1, -3.3, PI, 0)
    /* on Tuesday her wet coat lies in it, with a label sewn in */
    .mark('coat', -3.1, -3.3, PI, 0)
    .mark('calendar', -2.16, -3.2, PI, 0)
    .mark('fridge', -3.78, -0.74, -PI / 2, 0)
    .mark('backdoor', -1.45, -3.6, PI, 0)
    .mark('backyard', -1.45, -5.6, PI, GY)
    .mark('chairA', -3.6, -1.32, PI, 0)
    .mark('chairB', -2.75, -1.3, PI, 0)
    .mark('chairC', -3.57, -2.7, 0, 0)
    .mark('chairD', -2.71, -2.68, 0, 0)
    // living room
    .mark('living', -2.4, 1.6, -PI / 2, 0)
    .mark('sofa', -4.28, 1.75, PI / 2, 0)
    .mark('sofaA', -4.24, 1.32, PI / 2, 0)
    .mark('sofaB', -4.24, 1.78, PI / 2, 0)
    .mark('sofaC', -4.24, 2.22, PI / 2, 0)
    .mark('raychair', -1.42, 0.44, -0.12, 0)
    .mark('tv', -2.0, 3.1, PI * 0.28, 0)
    // the piano, the washroom, the sauna
    .mark('pianodoor', 1.3, 3.1, PI / 2, 0)
    .mark('piano', 3.42, 1.95, PI, 0)
    .mark('pianostool', 3.42, 1.43, PI, 0)
    .mark('rocker', 3.94, 3.15, -0.42, 0)
    .mark('washdoor', 1.3, -3.3, PI / 2, 0)
    .mark('wash', 4.15, -3.0, PI / 2, 0)
    .mark('saunadoor', 2.55, -2.35, 0, 0)
    .mark('sauna', 3.0, -1.2, 0, 0)
    .mark('benchA', 2.5, -0.62, PI, 0)
    .mark('benchB', 3.35, -0.14, PI, 0)
    // upstairs
    .mark('landing', 0.2, -2.0, PI, U)
    .mark('lookout', 0.05, 3.3, 0.32, U)
    .mark('kids', -1.6, 0.2, -PI / 2, U)
    .mark('kidsmid', -2.9, 0.4, -PI / 2, U)
    .mark('junebed', -3.55, 2.7, -PI / 2, U)
    .mark('tobybed', -3.55, -2.6, -PI / 2, U)
    .mark('guest', -2.62, 1.2, 0, U)
    .mark('desk', -1.95, 3.0, PI / 2, U)
    .mark('dress', -1.95, -3.0, PI / 2, U)
    .mark('window', -2.4, 3.4, 0, U)
    .mark('bedroomdoor', 1.3, -3.3, PI / 2, U)
    .mark('bedroom', 2.7, -2.4, PI / 2, U)
    .mark('uniform', 3.75, -2.75, PI / 2, U)
    .mark('bedside', 3.9, 2.98, PI / 2, U)
    .mark('bedL', 4.0, 1.62, PI / 2, U)
    .mark('bedR', 4.0, 2.28, PI / 2, U);
}
