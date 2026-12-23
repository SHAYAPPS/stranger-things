// The town outdoors. `town('day', 'wed')`: which hour, which day. The numbers are in `plan.ts`; every other file in this folder builds one part of it.
//
//   sky      the light, the lake, far hills          street   Main Street from curb to roof, the alley behind it
//   ground   roads, pavements, the path uphill       homes    ten houses and what is in their yards
//   west     station, church, police, the garage     hill     water tower, the plow, the overlook
//   east     school, square, boat for sale, park     harbor   promenade, pier, tug, bandstand
//   nature   trees, grass, leaves, smoke, water      spots    places for things to find, bottles
//   lamps    street lamps, and the one too many      lights   every light by name, for the last night
//   posters  "Missing", with tape                    life     cars, the bus, gulls far away
//   touch    what can be touched: `townLife(s)`      telescope, perch   the telescope; benches, swings, things to ride
//   ../festival   Lantern Night on top of all this
import { World } from '../../core/world';
import { cull } from '../../kit/cull';
import { Flora } from '../../kit/flora';
import { glowsOf } from '../../kit/glows';
import * as X from '../../kit/ext';
import { board } from '../../kit/signs';
import { Cloths } from '../../kit/street';
import { mat } from '../../gfx/materials';
import { festival } from '../festival';
import { BOUNDS, parse, type Day, type Town, type TownV } from './plan';
import { Lights } from './lights';
import { envOf } from './sky';
import { ground } from './ground';
import { west } from './west';
import { east } from './east';
import { harbor } from './harbor';
import { flags, street } from './street';
import { homes } from './homes';
import { hill } from './hill';
import { nature } from './nature';
import { spots } from './spots';
import { life } from './life';
import { PI } from '../../core/util';
export { HOUSES, LAMPS, type Day, type TownV } from './plan';
export type { Poster, Posters } from './posters';
export type { Extra } from './lamps';
export { tower } from './west';
export function town(hour: string = 'day', which?: string): World {
  const [v, day] = parse(hour, which),
    w = new World(),
    G = glowsOf(w),
    sun = v === 'day',
    fin = v === 'final',
    T: Town = {
      w,
      b: w.b,
      G,
      fl: new Flora(w),
      cl: new Cloths(w),
      L: new Lights(w),
      v,
      day,
      sun,
      on: v === 'night' || v === 'fest' || v === 'late',
      lit: !sun,
      fest: v === 'fest',
      fin,
      keep: [],
    };
  T.fl.cell = 88;
  w.name = 'town';
  w.env = envOf(v, day);
  w.phys.bounds = BOUNDS;
  w.obj.lights = T.L;
  w.obj.moths = G.moths;
  w.obj.day = day;
  ground(T);
  west(T);
  east(T);
  harbor(T);
  street(T);
  homes(T);
  flags(T);
  hill(T);
  if (T.fest) festival(T);
  edges(T);
  spots(T);
  nature(T);
  life(T);
  T.cl.build();
  w.build();
  cull(w);
  return w;
}
/** what a road needs to be a road: wires all along Shoreline Road, and a sign that counts */
function edges(T: Town) {
  const { w, b } = T;
  let was: ReturnType<typeof X.pole> | null = null;
  for (let x = 132; x > -116; x -= 34) {
    const p = X.pole(w, x, 32.8, PI / 2);
    if (was) X.wires(w, was, p, 1.2);
    was = p;
  }
  b.push()
    .t(131.5, 0, 34.6)
    .ry(PI / 2 - 0.2);
  b.use(mat('stone'));
  for (const s of [1, -1]) b.box(s * 1.7, -0.2, 0, 0.5, 2.6, 0.5);
  for (const s of [0, PI]) {
    b.push().ry(s);
    board(b, 0, 1.6, 0.05, 2.9, 1.25, 'Marrow', { sub: 'pop. 2,913', bg: '#1f3b38' });
    b.pop();
  }
  b.pop();
}
