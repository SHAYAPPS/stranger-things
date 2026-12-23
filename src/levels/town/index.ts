// The town outdoors. `town('day', 'wed')`: which hour, which day. The numbers are in `plan.ts`; every other file in this folder builds one part of it.
//
//   sky      the light, the lake, far hills          street   Main Street from curb to roof, the alley behind it
//   ground   roads, pavements, the path uphill       homes    ten houses and what is in their yards
//   west     station, church, police, the garage     hill     water tower, the plow, the overlook
//   east     school, square, boat for sale, park     harbor   promenade, pier, tug, bandstand
//   nature   trees, grass, leaves, smoke, water      spots    places for things to find, bottles
//   life     cars, the bus, gulls far away           touch    what can be touched: `townLife(s)`
//   lights   every lamp by name                      ../festival   Lantern Night on top of all this
import { World } from '../../core/world';
import type { Builder } from '../../gfx/builder';
import { Flora } from '../../kit/flora';
import { glowsOf } from '../../kit/glows';
import * as X from '../../kit/ext';
import { cutOf, board, missing } from '../../kit/signs';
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
export { HOUSES, type Day, type TownV } from './plan';
export { tower } from './west';
export function town(hour: string = 'day', which?: string): World {
  const [v, day] = parse(hour, which),
    w = new World(88),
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
      miss: null,
      keep: [],
    };
  T.fl.cell = 88;
  w.name = 'town';
  w.env = envOf(v, day);
  w.phys.bounds = BOUNDS;
  /* he has been gone since Monday night. By Saturday noon he is taking them down himself */
  if (['tue', 'wed', 'thu', 'fri'].includes(day) || (day === 'sat' && sun)) T.miss = cutOf(missing());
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
  fewer(w.b);
  w.build();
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
/** Bits of one material lie all over town, and each would be a draw of its own. Whatever is small goes into one */
function fewer(b: Builder, small = 900) {
  const by = new Map<string, any[]>();
  for (const g of b.gs.values()) {
    if (!g.i.length) continue;
    const k = (g.mat as any).uuid + g.cast + g.recv;
    by.has(k) ? by.get(k)!.push(g) : by.set(k, [g]);
  }
  b.gs.clear();
  let n = 0;
  for (const a of by.values()) {
    a.sort((p, q) => q.i.length - p.i.length);
    const big = a.filter((g) => g.i.length >= small * 3),
      rest = a.filter((g) => g.i.length < small * 3);
    if (rest.length) {
      /* nothing worth a piece of its own: all in one */
      const to = rest.length === 1 ? rest[0] : big.length === 1 && rest.reduce((s, g) => s + g.i.length, 0) < small * 3 ? big[0] : rest[0];
      for (const g of rest) {
        if (g === to) continue;
        const o = to.p.length / 3;
        for (const v of g.p) to.p.push(v);
        for (const v of g.n) to.n.push(v);
        for (const v of g.u) to.u.push(v);
        for (const v of g.c) to.c.push(v);
        for (const v of g.i) to.i.push(v + o);
      }
      if (!big.includes(to)) big.push(to);
    }
    for (const g of big) b.gs.set('m' + n++, g);
  }
}
export type Variant = [TownV, Day];
