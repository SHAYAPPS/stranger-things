// How people and dogs find their way through all this.
import type { Vector3 } from 'three';
import type { World } from '../../core/world';
import { Col, Phys } from '../../core/phys';
import { F } from './plan';
/** Two things the path finder does not know, because it thinks in steps of half a metre. That nobody can step across what is thinner than that: a post,
 * or a line of dominoes. So while it thinks, thin things are thick. And that the last step matters: whoever is sent to a mark ends up on it */
export function ways(w: World) {
  const P = w.phys,
    find = P.path,
    fat = [0.13, 0.2].map((half, dog) => {
      const twin = new Phys();
      for (const c of P.cols) {
        const y = c.y0 > F - 0.5 ? F : 0;
        /* a slope, a thing to step on, a thing to walk under, a thing that is thick enough */
        if (c.k === 2 || c.y1 <= y + 0.42 || c.y0 >= y + (dog ? 0.4 : 1.2) || (c.hw >= half && c.hd >= half)) continue;
        const t: Col & { of?: Col } = { ...c, hw: Math.max(c.hw, half), hd: Math.max(c.hd, half), of: c } as Col;
        /* Toby's corner is so narrow that this one may only grow away from him */
        if (c.tag === 'domino' && c.x < -1.1 && c.z > 3.6) t.z += half - Math.min(c.hw, c.hd) + 0.01;
        twin.add(t);
      }
      return twin.grid as Map<number, (Col & { of: Col })[]>;
    });
  P.path = function (a, b, r = 0.3, lim) {
    const own = P.grid;
    P.grid = new Map(own);
    for (const [k, l] of fat[r < 0.22 ? 1 : 0]) P.grid.set(k, [...(own.get(k) ?? []), ...l.filter((t) => !t.of.off)]);
    const way = find.call(this, a, b, r, lim);
    P.grid = own;
    if (way && arrives(P, way[way.length - 1], b, r)) way.push(b.clone());
    return way;
  };
}
/** does somebody who walks straight at it get there? */
function arrives(P: Phys, from: Vector3, to: Vector3, r: number) {
  const p = from.clone(),
    L = Math.hypot(to.x - p.x, to.z - p.z);
  if (L < 0.12 || L > 2.2 || Math.abs(to.y - p.y) > 0.45) return false;
  for (let i = 0; i < L * 30; i++) {
    const dx = to.x - p.x,
      dz = to.z - p.z,
      d = Math.hypot(dx, dz);
    if (d < 0.06) return true;
    p.x += (dx / d) * 0.05;
    p.z += (dz / d) * 0.05;
    p.y = P.ground(p.x, p.z, p.y);
    P.resolve(p, r, 1.2);
  }
  return false;
}
